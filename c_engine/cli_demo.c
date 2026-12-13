#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <limits.h>
#include "hybrid_bplus_tree.h"

/* ---------- interactive demonstration (preserves original menu program) ---------- */

void show_buffer(HybridBPlusTree *t) {
    printf("Pending buffer (%d/%d): [", t->buffer_count, BUFFER_SIZE);
    for (int i = 0; i < t->buffer_count; i++) {
        if (i) printf(", ");
        printf("%d", t->buffer[i]);
    }
    printf("]\n");
}

void print_tree_cli(Node *node, int depth) {
    if (node == NULL) return;
    for (int i = 0; i < depth; i++) printf("  ");
    printf("%s[", node->is_leaf ? "Leaf " : "Node ");
    for (int i = 0; i < node->num_keys; i++) {
        printf("%d%s", node->keys[i], (i + 1 < node->num_keys) ? " " : "");
    }
    printf("]\n");
    if (!node->is_leaf) {
        for (int i = 0; i <= node->num_keys; i++) {
            print_tree_cli(node->children[i], depth + 1);
        }
    }
}

int read_integer(const char *prompt, int *result) {
    char line[128];
    char *end;
    long value;
    printf("%s", prompt);
    if (!fgets(line, sizeof(line), stdin)) return 0;
    if (!strchr(line, '\n') && !feof(stdin)) {
        int ch;
        while ((ch = getchar()) != '\n' && ch != EOF) {}
        return -1;
    }
    value = strtol(line, &end, 10);
    if (end == line) return -1;
    while (*end == ' ' || *end == '\t' || *end == '\n' || *end == '\r') end++;
    if (*end != '\0' || value < INT_MIN || value > INT_MAX) return -1;
    *result = (int)value;
    return 1;
}

int main(void) {
    HybridBPlusTree *t = create_tree();
    int choice, key, low, high, status;
    if (!t) {
        fprintf(stderr, "Cannot allocate tree.\n");
        return 1;
    }
    for (;;) {
        printf("\n=== HYBRID B+ TREE (ORDER %d, BUFFER %d) ===\n", ORDER, BUFFER_SIZE);
        puts("1. Insert a key");
        puts("2. Search for a key (checks buffer and tree)");
        puts("3. Range query (flushes buffer first)");
        puts("4. Display tree and pending buffer");
        puts("5. Flush pending buffer");
        puts("6. Exit");
        status = read_integer("Choose an option: ", &choice);
        if (status == 0) break;
        if (status < 0) {
            puts("Please enter a valid integer.");
            continue;
        }
        switch (choice) {
            case 1:
                status = read_integer("Enter integer key: ", &key);
                if (status == 0) goto finish;
                if (status < 0) { puts("Invalid key."); break; }
                if (hybrid_search(t, key)) {
                    printf("Key %d already exists; duplicate ignored.\n", key);
                } else {
                    hybrid_insert(t, key, NULL);
                    printf("Key %d accepted.\n", key);
                    show_buffer(t);
                }
                break;
            case 2:
                status = read_integer("Search key: ", &key);
                if (status == 0) goto finish;
                if (status < 0) { puts("Invalid key."); break; }
                printf("Key %d: %s\n", key, hybrid_search(t, key) ? "FOUND" : "NOT FOUND");
                break;
            case 3:
                status = read_integer("Lower bound: ", &low);
                if (status == 0) goto finish;
                if (status < 0) { puts("Invalid lower bound."); break; }
                status = read_integer("Upper bound: ", &high);
                if (status == 0) goto finish;
                if (status < 0) { puts("Invalid upper bound."); break; }
                if (low > high) { puts("Lower bound cannot exceed upper bound."); break; }
                {
                    RangeResult rr;
                    hybrid_range_query_collect(t, low, high, &rr);
                    printf("Range [%d, %d]: ", low, high);
                    if (rr.count == 0) {
                        printf("(none)\n");
                    } else {
                        for (int i = 0; i < rr.count; i++) {
                            printf("%d ", rr.keys[i]);
                        }
                        printf("\n");
                    }
                }
                break;
            case 4:
                puts("Current persisted B+ Tree:");
                print_tree_cli(t->root, 0);
                show_buffer(t);
                break;
            case 5:
                flush_buffer(t, NULL);
                puts("Pending values are now in the tree.");
                break;
            case 6:
                goto finish;
            default:
                puts("Choose a number from 1 to 6.");
        }
    }
finish:
    destroy_tree(t);
    puts("Program ended; allocated nodes released.");
    return 0;
}
