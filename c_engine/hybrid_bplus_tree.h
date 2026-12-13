#ifndef HYBRID_BPLUS_TREE_H
#define HYBRID_BPLUS_TREE_H

#ifdef __cplusplus
extern "C" {
#endif

#define ORDER 4                 /* max children per internal node */
#define MAX_KEYS (ORDER - 1)    /* max keys per node (3)          */
#define MIN_LEAF_KEYS ((ORDER + 1) / 2)
#define BUFFER_SIZE 4            /* insertion buffer capacity      */

/* Node structure preserving the original C definitions */
typedef struct Node {
    int id;                             /* unique ID for tracking / visualization */
    int is_leaf;
    int num_keys;
    int keys[MAX_KEYS + 1];             /* +1 slot to simplify overflow handling */
    struct Node *children[MAX_KEYS + 2];
    struct Node *next;                   /* leaf-to-leaf linked list */
    struct Node *parent;
} Node;

typedef struct {
    unsigned long long leaf_splits;
    unsigned long long internal_splits;
    unsigned long long buffer_flushes;
    unsigned long long total_insert_ops;
    unsigned long long total_search_ops;
    unsigned long long total_range_ops;
} TreeStats;

typedef struct {
    Node *root;
    int buffer[BUFFER_SIZE];
    int buffer_count;
    int next_node_id;
    TreeStats stats;
} HybridBPlusTree;

/* Detailed point search diagnostics */
typedef struct {
    int found;
    int in_buffer;
    int visited_count;
    int visited_node_ids[64];
    int visited_keys_inspected;
    int comparisons;
    int target_leaf_id;
} SearchResult;

/* Step event for visual explanations */
typedef struct {
    int event_type; /* 1: APPEND_BUFFER, 2: SORT_BUFFER, 3: FIT_LEAF, 4: SPLIT_LEAF, 5: SPLIT_INTERNAL, 6: NEW_ROOT, 7: BUFFER_RESET */
    char description[256];
    int key;
    int node_id;
} StepEvent;

typedef struct {
    int count;
    StepEvent events[64];
} EventLog;

/* Range query output */
typedef struct {
    int count;
    int keys[2048];
    int visited_leaves_count;
    int visited_leaf_ids[256];
} RangeResult;

/* Function prototypes */
Node *create_node(HybridBPlusTree *t, int is_leaf);
HybridBPlusTree *create_tree(void);
void destroy_nodes(Node *node);
void destroy_tree(HybridBPlusTree *t);

Node *find_leaf(Node *node, int key);
int tree_search(Node *root, int key);
int plain_tree_search(HybridBPlusTree *t, int key);
SearchResult detailed_search(HybridBPlusTree *t, int key);

void insert_into_parent(HybridBPlusTree *t, Node *left, int key, Node *right, EventLog *log);
void insert_into_leaf(Node *leaf, int key);
void split_leaf(HybridBPlusTree *t, Node *leaf, int key, EventLog *log);
void split_internal(HybridBPlusTree *t, Node *node, int key, Node *right_child, EventLog *log);
void tree_insert(HybridBPlusTree *t, int key, EventLog *log);

int cmp_int(const void *a, const void *b);
void flush_buffer(HybridBPlusTree *t, EventLog *log);
int hybrid_insert(HybridBPlusTree *t, int key, EventLog *log);
int hybrid_search(HybridBPlusTree *t, int key);
void hybrid_range_query_collect(HybridBPlusTree *t, int low, int high, RangeResult *res);

/* Direct insertion for benchmarking Conventional B+ Tree */
void direct_tree_insert(HybridBPlusTree *t, int key, EventLog *log);

/* Tree structure metrics */
int get_tree_height(HybridBPlusTree *t);
int count_leaves(Node *node);
int count_internals(Node *node);
int count_total_keys(HybridBPlusTree *t);

/* JSON serialization for UI visualization */
char *export_tree_json(HybridBPlusTree *t);
void free_json_string(char *str);

#ifdef __cplusplus
}
#endif

#endif /* HYBRID_BPLUS_TREE_H */
