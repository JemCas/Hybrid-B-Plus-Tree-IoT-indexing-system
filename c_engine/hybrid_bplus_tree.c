#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include "hybrid_bplus_tree.h"

/* ---------- construction ---------- */

Node *create_node(HybridBPlusTree *t, int is_leaf) {
    Node *n = (Node *)malloc(sizeof(Node));
    if (!n) return NULL;
    n->id = (t != NULL) ? (++t->next_node_id) : 1;
    n->is_leaf = is_leaf;
    n->num_keys = 0;
    n->next = NULL;
    n->parent = NULL;
    for (int i = 0; i < MAX_KEYS + 2; i++) {
        n->children[i] = NULL;
    }
    return n;
}

HybridBPlusTree *create_tree(void) {
    HybridBPlusTree *t = (HybridBPlusTree *)malloc(sizeof(HybridBPlusTree));
    if (!t) return NULL;
    t->next_node_id = 0;
    t->root = create_node(t, 1);   /* tree starts as a single empty leaf */
    t->buffer_count = 0;
    for (int i = 0; i < BUFFER_SIZE; i++) {
        t->buffer[i] = 0;
    }
    t->stats.leaf_splits = 0;
    t->stats.internal_splits = 0;
    t->stats.buffer_flushes = 0;
    t->stats.total_insert_ops = 0;
    t->stats.total_search_ops = 0;
    t->stats.total_range_ops = 0;
    return t;
}

void destroy_nodes(Node *node) {
    if (!node) return;
    if (!node->is_leaf) {
        for (int i = 0; i <= node->num_keys; i++) {
            if (node->children[i]) {
                destroy_nodes(node->children[i]);
            }
        }
    }
    free(node);
}

void destroy_tree(HybridBPlusTree *t) {
    if (!t) return;
    if (t->root) {
        destroy_nodes(t->root);
        t->root = NULL;
    }
    free(t);
}

/* Helper to record step events if log is enabled */
static void add_event(EventLog *log, int type, const char *desc, int key, int node_id) {
    if (!log || log->count >= 64) return;
    log->events[log->count].event_type = type;
    log->events[log->count].key = key;
    log->events[log->count].node_id = node_id;
    snprintf(log->events[log->count].description, sizeof(log->events[log->count].description), "%s", desc);
    log->count++;
}

/* ---------- search ---------- */

/* Descend from root to the leaf that would contain `key`. */
Node *find_leaf(Node *node, int key) {
    if (!node) return NULL;
    while (!node->is_leaf) {
        int i = 0;
        while (i < node->num_keys && key >= node->keys[i]) i++;
        node = node->children[i];
        if (!node) break;
    }
    return node;
}

int tree_search(Node *root, int key) {
    if (!root) return 0;
    Node *leaf = find_leaf(root, key);
    if (!leaf) return 0;
    for (int i = 0; i < leaf->num_keys; i++) {
        if (leaf->keys[i] == key) return 1;
    }
    return 0;
}

int plain_tree_search(HybridBPlusTree *t, int key) {
    if (!t || !t->root) return 0;
    return tree_search(t->root, key);
}

SearchResult detailed_search(HybridBPlusTree *t, int key) {
    SearchResult res;
    memset(&res, 0, sizeof(SearchResult));
    if (!t) return res;

    t->stats.total_search_ops++;

    /* 1. First check the pending insertion buffer */
    for (int i = 0; i < t->buffer_count; i++) {
        res.comparisons++;
        if (t->buffer[i] == key) {
            res.found = 1;
            res.in_buffer = 1;
            return res;
        }
    }

    /* 2. Traverse tree from root */
    Node *curr = t->root;
    if (!curr) return res;

    while (curr) {
        if (res.visited_count < 64) {
            res.visited_node_ids[res.visited_count++] = curr->id;
        }

        if (curr->is_leaf) {
            res.target_leaf_id = curr->id;
            for (int i = 0; i < curr->num_keys; i++) {
                res.comparisons++;
                res.visited_keys_inspected++;
                if (curr->keys[i] == key) {
                    res.found = 1;
                    return res;
                }
            }
            break;
        } else {
            int i = 0;
            while (i < curr->num_keys) {
                res.comparisons++;
                res.visited_keys_inspected++;
                if (key >= curr->keys[i]) {
                    i++;
                } else {
                    break;
                }
            }
            curr = curr->children[i];
        }
    }

    return res;
}

/* ---------- insertion into the tree ---------- */

/* Insert `key` into a leaf that has room; keeps keys sorted. */
void insert_into_leaf(Node *leaf, int key) {
    int i = leaf->num_keys - 1;
    while (i >= 0 && leaf->keys[i] > key) {
        leaf->keys[i + 1] = leaf->keys[i];
        i--;
    }
    leaf->keys[i + 1] = key;
    leaf->num_keys++;
}

/* Split an overfull leaf into two, link them, and push the first key of
 * the new right leaf up into the parent (COPY UP - leaves keep all data). */
void split_leaf(HybridBPlusTree *t, Node *leaf, int key, EventLog *log) {
    t->stats.leaf_splits++;

    int temp[MAX_KEYS + 1];
    int i = 0, j = 0;
    int inserted = 0;
    for (i = 0; i < leaf->num_keys; i++) {
        if (!inserted && leaf->keys[i] > key) {
            temp[j++] = key;
            inserted = 1;
        }
        temp[j++] = leaf->keys[i];
    }
    if (!inserted) temp[j++] = key;

    Node *new_leaf = create_node(t, 1);
    int split_point = (MAX_KEYS + 1) / 2;

    leaf->num_keys = 0;
    for (i = 0; i < split_point; i++) {
        leaf->keys[leaf->num_keys++] = temp[i];
    }

    new_leaf->num_keys = 0;
    for (i = split_point; i < MAX_KEYS + 1; i++) {
        new_leaf->keys[new_leaf->num_keys++] = temp[i];
    }

    new_leaf->next = leaf->next;
    leaf->next = new_leaf;
    new_leaf->parent = leaf->parent;

    if (log) {
        char msg[256];
        snprintf(msg, sizeof(msg),
                 "Leaf [Node %d] split: left retains [%d], right [Node %d] receives [%d, %d]. Copying up key %d to parent.",
                 leaf->id, leaf->keys[0], new_leaf->id, new_leaf->keys[0],
                 (new_leaf->num_keys > 1 ? new_leaf->keys[1] : -1), new_leaf->keys[0]);
        add_event(log, 4, msg, key, leaf->id);
    }

    insert_into_parent(t, leaf, new_leaf->keys[0], new_leaf, log);
}

/* Split an overfull internal node; the middle key MOVES UP (not copied),
 * since internal nodes hold only routing keys, not data. */
void split_internal(HybridBPlusTree *t, Node *node, int key, Node *right_child, EventLog *log) {
    t->stats.internal_splits++;

    int temp_keys[MAX_KEYS + 1];
    Node *temp_children[MAX_KEYS + 2];
    int i, j;

    for (i = 0; i < node->num_keys; i++) temp_keys[i] = node->keys[i];
    for (i = 0; i <= node->num_keys; i++) temp_children[i] = node->children[i];

    /* find insertion position for the new key/child pair */
    i = 0;
    while (i < node->num_keys && node->keys[i] < key) i++;
    for (j = node->num_keys; j > i; j--) temp_keys[j] = temp_keys[j - 1];
    temp_keys[i] = key;
    for (j = node->num_keys + 1; j > i + 1; j--) temp_children[j] = temp_children[j - 1];
    temp_children[i + 1] = right_child;

    int total = node->num_keys + 1;
    int mid = total / 2;
    int mid_key = temp_keys[mid];

    node->num_keys = 0;
    for (i = 0; i < mid; i++) node->keys[node->num_keys++] = temp_keys[i];
    for (i = 0; i <= mid; i++) {
        node->children[i] = temp_children[i];
        if (node->children[i]) node->children[i]->parent = node;
    }

    Node *new_node = create_node(t, 0);
    new_node->num_keys = 0;
    for (i = mid + 1; i < total; i++) new_node->keys[new_node->num_keys++] = temp_keys[i];
    for (i = mid + 1; i <= total; i++) {
        new_node->children[i - mid - 1] = temp_children[i];
        if (new_node->children[i - mid - 1]) new_node->children[i - mid - 1]->parent = new_node;
    }
    new_node->parent = node->parent;

    if (log) {
        char msg[256];
        snprintf(msg, sizeof(msg),
                 "Internal [Node %d] split: middle routing key %d MOVES UP to parent. Node %d and Node %d separated.",
                 node->id, mid_key, node->id, new_node->id);
        add_event(log, 5, msg, mid_key, node->id);
    }

    insert_into_parent(t, node, mid_key, new_node, log);
}

/* Push a routing key up into left's parent, creating a new root if left
 * was already the root -- the ONLY way tree height increases. */
void insert_into_parent(HybridBPlusTree *t, Node *left, int key, Node *right, EventLog *log) {
    Node *parent = left->parent;

    if (parent == NULL) {
        Node *new_root = create_node(t, 0);
        new_root->keys[0] = key;
        new_root->num_keys = 1;
        new_root->children[0] = left;
        new_root->children[1] = right;
        left->parent = new_root;
        right->parent = new_root;
        t->root = new_root;

        if (log) {
            char msg[256];
            snprintf(msg, sizeof(msg),
                     "New root created [Node %d] with routing key [%d]. Tree height increased to %d.",
                     new_root->id, key, get_tree_height(t));
            add_event(log, 6, msg, key, new_root->id);
        }
        return;
    }

    if (parent->num_keys < MAX_KEYS) {
        int i = parent->num_keys - 1;
        while (i >= 0 && parent->keys[i] > key) {
            parent->keys[i + 1] = parent->keys[i];
            parent->children[i + 2] = parent->children[i + 1];
            i--;
        }
        parent->keys[i + 1] = key;
        parent->children[i + 2] = right;
        parent->num_keys++;
        right->parent = parent;

        if (log) {
            char msg[256];
            snprintf(msg, sizeof(msg), "Routing key %d inserted into existing parent [Node %d].", key, parent->id);
            add_event(log, 3, msg, key, parent->id);
        }
    } else {
        split_internal(t, parent, key, right, log);
    }
}

/* Insert one key directly into the tree structure (bypasses the buffer). */
void tree_insert(HybridBPlusTree *t, int key, EventLog *log) {
    Node *leaf = find_leaf(t->root, key);
    if (!leaf) return;

    if (leaf->num_keys < MAX_KEYS) {
        insert_into_leaf(leaf, key);
        if (log) {
            char msg[256];
            snprintf(msg, sizeof(msg), "Key %d fits directly into leaf [Node %d] without splitting.", key, leaf->id);
            add_event(log, 3, msg, key, leaf->id);
        }
    } else {
        split_leaf(t, leaf, key, log);
    }
}

/* Direct tree insert for benchmarking conventional B+ Tree */
void direct_tree_insert(HybridBPlusTree *t, int key, EventLog *log) {
    t->stats.total_insert_ops++;
    tree_insert(t, key, log);
}

/* ---------- comparator for the buffer sort ---------- */
int cmp_int(const void *a, const void *b) {
    return (*(int *)a - *(int *)b);
}

/* ---------- the "hybrid" layer ---------- */

/* Flush the buffer: sort it once, then insert each key into the tree in
 * order. Sorting first means each tree_insert lands progressively deeper
 * to the right, so most flushes only touch the rightmost path. */
void flush_buffer(HybridBPlusTree *t, EventLog *log) {
    if (!t || t->buffer_count == 0) return;
    t->stats.buffer_flushes++;

    if (log) {
        char msg[256];
        snprintf(msg, sizeof(msg), "Buffer full (%d/%d): sorting buffer keys with qsort().", t->buffer_count, BUFFER_SIZE);
        add_event(log, 2, msg, 0, 0);
    }

    qsort(t->buffer, t->buffer_count, sizeof(int), cmp_int);

    for (int i = 0; i < t->buffer_count; i++) {
        tree_insert(t, t->buffer[i], log);
    }

    if (log) {
        char msg[256];
        snprintf(msg, sizeof(msg), "Buffer flush complete: %d keys merged into B+ Tree. Buffer reset to 0/%d.", t->buffer_count, BUFFER_SIZE);
        add_event(log, 7, msg, 0, 0);
    }

    t->buffer_count = 0;
}

/* Public insert: O(1) append to the buffer; only touches the tree (and
 * only then possibly triggers a split) once every BUFFER_SIZE inserts. */
int hybrid_insert(HybridBPlusTree *t, int key, EventLog *log) {
    if (!t) return -1;
    t->stats.total_insert_ops++;

    t->buffer[t->buffer_count++] = key;

    if (log) {
        char msg[256];
        snprintf(msg, sizeof(msg), "Key %d entered insertion buffer (occupancy now %d/%d).", key, t->buffer_count, BUFFER_SIZE);
        add_event(log, 1, msg, key, 0);
    }

    if (t->buffer_count == BUFFER_SIZE) {
        flush_buffer(t, log);
        return 1; /* flushed */
    }
    return 0; /* held in buffer */
}

/* Search must check the buffer too, since a key might not be flushed yet. */
int hybrid_search(HybridBPlusTree *t, int key) {
    if (!t) return 0;
    for (int i = 0; i < t->buffer_count; i++) {
        if (t->buffer[i] == key) return 1;
    }
    return tree_search(t->root, key);
}

/* Range query: flush first so every matching key is in the tree, then
 * find the starting leaf and walk the leaf-linked-list rightward. */
void hybrid_range_query_collect(HybridBPlusTree *t, int low, int high, RangeResult *res) {
    if (!t || !res) return;
    t->stats.total_range_ops++;
    memset(res, 0, sizeof(RangeResult));

    flush_buffer(t, NULL);

    Node *leaf = find_leaf(t->root, low);
    while (leaf != NULL) {
        if (res->visited_leaves_count < 256) {
            res->visited_leaf_ids[res->visited_leaves_count++] = leaf->id;
        }

        for (int i = 0; i < leaf->num_keys; i++) {
            if (leaf->keys[i] >= low && leaf->keys[i] <= high) {
                if (res->count < 2048) {
                    res->keys[res->count++] = leaf->keys[i];
                }
            }
            if (leaf->keys[i] > high) {
                leaf = NULL;
                break;
            }
        }
        if (leaf) leaf = leaf->next;
    }
}

/* ---------- tree metrics ---------- */

int get_tree_height(HybridBPlusTree *t) {
    if (!t || !t->root) return 0;
    int h = 1;
    Node *curr = t->root;
    while (!curr->is_leaf) {
        h++;
        curr = curr->children[0];
        if (!curr) break;
    }
    return h;
}

int count_leaves(Node *node) {
    if (!node) return 0;
    if (node->is_leaf) return 1;
    int total = 0;
    for (int i = 0; i <= node->num_keys; i++) {
        total += count_leaves(node->children[i]);
    }
    return total;
}

int count_internals(Node *node) {
    if (!node || node->is_leaf) return 0;
    int total = 1;
    for (int i = 0; i <= node->num_keys; i++) {
        total += count_internals(node->children[i]);
    }
    return total;
}

static int count_tree_keys(Node *node) {
    if (!node) return 0;
    if (node->is_leaf) return node->num_keys;
    int total = 0;
    for (int i = 0; i <= node->num_keys; i++) {
        total += count_tree_keys(node->children[i]);
    }
    return total;
}

int count_total_keys(HybridBPlusTree *t) {
    if (!t) return 0;
    int in_tree = count_tree_keys(t->root);
    return in_tree + t->buffer_count;
}

/* ---------- JSON Export for UI Visualization ---------- */

typedef struct {
    char *buffer;
    size_t capacity;
    size_t length;
} JsonBuffer;

static void json_buf_init(JsonBuffer *jb) {
    jb->capacity = 8192;
    jb->length = 0;
    jb->buffer = (char *)malloc(jb->capacity);
    if (jb->buffer) jb->buffer[0] = '\0';
}

static void json_buf_append(JsonBuffer *jb, const char *str) {
    if (!jb->buffer || !str) return;
    size_t len = strlen(str);
    if (jb->length + len + 1 >= jb->capacity) {
        jb->capacity = (jb->capacity + len + 4096) * 2;
        jb->buffer = (char *)realloc(jb->buffer, jb->capacity);
    }
    if (jb->buffer) {
        memcpy(jb->buffer + jb->length, str, len + 1);
        jb->length += len;
    }
}

static void serialize_node_json(Node *node, int level, JsonBuffer *jb, int *is_first) {
    if (!node) return;

    if (!(*is_first)) {
        json_buf_append(jb, ",");
    }
    *is_first = 0;

    char parent_str[32];
    char next_str[32];
    if (node->parent) {
        snprintf(parent_str, sizeof(parent_str), "%d", node->parent->id);
    } else {
        snprintf(parent_str, sizeof(parent_str), "null");
    }

    if (node->next) {
        snprintf(next_str, sizeof(next_str), "%d", node->next->id);
    } else {
        snprintf(next_str, sizeof(next_str), "null");
    }

    char temp[512];
    snprintf(temp, sizeof(temp),
             "{\"id\":%d,\"is_leaf\":%s,\"level\":%d,\"parent_id\":%s,\"next_id\":%s,\"num_keys\":%d,\"keys\":[",
             node->id,
             node->is_leaf ? "true" : "false",
             level,
             parent_str,
             next_str,
             node->num_keys);
    json_buf_append(jb, temp);

    for (int i = 0; i < node->num_keys; i++) {
        snprintf(temp, sizeof(temp), "%s%d", (i > 0 ? "," : ""), node->keys[i]);
        json_buf_append(jb, temp);
    }
    json_buf_append(jb, "],\"children_ids\":[");

    if (!node->is_leaf) {
        for (int i = 0; i <= node->num_keys; i++) {
            if (node->children[i]) {
                snprintf(temp, sizeof(temp), "%s%d", (i > 0 ? "," : ""), node->children[i]->id);
                json_buf_append(jb, temp);
            }
        }
    }
    json_buf_append(jb, "]}");

    if (!node->is_leaf) {
        for (int i = 0; i <= node->num_keys; i++) {
            if (node->children[i]) {
                serialize_node_json(node->children[i], level + 1, jb, is_first);
            }
        }
    }
}

char *export_tree_json(HybridBPlusTree *t) {
    if (!t) return NULL;
    JsonBuffer jb;
    json_buf_init(&jb);
    if (!jb.buffer) return NULL;

    char header[1024];
    int height = get_tree_height(t);
    int leaf_count = count_leaves(t->root);
    int internal_count = count_internals(t->root);
    int total_keys = count_total_keys(t);

    snprintf(header, sizeof(header),
             "{\"root_id\":%d,\"height\":%d,\"leaf_count\":%d,\"internal_count\":%d,\"total_keys\":%d,"
             "\"buffer_capacity\":%d,\"buffer_count\":%d,\"buffer\":[",
             t->root ? t->root->id : 0,
             height,
             leaf_count,
             internal_count,
             total_keys,
             BUFFER_SIZE,
             t->buffer_count);
    json_buf_append(&jb, header);

    for (int i = 0; i < t->buffer_count; i++) {
        char buf_str[32];
        snprintf(buf_str, sizeof(buf_str), "%s%d", (i > 0 ? "," : ""), t->buffer[i]);
        json_buf_append(&jb, buf_str);
    }

    snprintf(header, sizeof(header),
             "],\"stats\":{\"leaf_splits\":%llu,\"internal_splits\":%llu,\"buffer_flushes\":%llu,"
             "\"total_insert_ops\":%llu,\"total_search_ops\":%llu,\"total_range_ops\":%llu},"
             "\"nodes\":[",
             t->stats.leaf_splits,
             t->stats.internal_splits,
             t->stats.buffer_flushes,
             t->stats.total_insert_ops,
             t->stats.total_search_ops,
             t->stats.total_range_ops);
    json_buf_append(&jb, header);

    int is_first = 1;
    if (t->root) {
        serialize_node_json(t->root, 0, &jb, &is_first);
    }

    json_buf_append(&jb, "]}");
    return jb.buffer;
}

void free_json_string(char *str) {
    if (str) free(str);
}
