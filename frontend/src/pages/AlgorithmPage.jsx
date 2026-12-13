import React, { useState } from 'react';
import { BookOpen, Code2, ChevronDown, ChevronRight, Calculator, Table, Info } from 'lucide-react';

export default function AlgorithmPage() {
  const [activeFuncIndex, setActiveFuncIndex] = useState(0);

  const functionsData = [
    {
      name: "create_node(int is_leaf)",
      signature: "Node *create_node(int is_leaf);",
      purpose: "Allocates and initializes a new B+ Tree node on the heap, setting its leaf flag, zeroing key counts, and initializing all child and sibling pointers to NULL.",
      timeComplexity: "O(1)",
      spaceComplexity: "O(ORDER) = O(1) space per node",
      pseudocode: `function create_node(is_leaf):
    node = allocate(sizeof(Node))
    node.is_leaf = is_leaf
    node.num_keys = 0
    node.next = NULL
    node.parent = NULL
    for i from 0 to MAX_KEYS + 1:
        node.children[i] = NULL
    return node`,
      explanation: "Performs fixed-size heap allocation for a Node struct containing 4 key slots (3 data + 1 overflow buffer) and 5 child pointers. Assigns NULL to both the leaf-to-leaf 'next' link and parent pointer.",
      workedExample: "Calling create_node(1) produces a Leaf node ready to receive up to 3 keys. Calling create_node(0) allocates an Internal routing node."
    },
    {
      name: "create_tree()",
      signature: "HybridBPlusTree *create_tree();",
      purpose: "Initializes the top-level Hybrid B+ Tree container, setting up the initial root as a single empty leaf and clearing the 4-slot buffer.",
      timeComplexity: "O(1)",
      spaceComplexity: "O(1) memory for container struct",
      pseudocode: `function create_tree():
    tree = allocate(sizeof(HybridBPlusTree))
    tree.root = create_node(is_leaf = 1)
    tree.buffer_count = 0
    return tree`,
      explanation: "Initializes the tree at height 1 with an empty leaf root. Sets the buffer occupancy counter to 0 so the first 4 incoming sensor keys are routed into the in-memory array.",
      workedExample: "create_tree() returns a pointer to a struct holding root -> Node#1 (Leaf, 0 keys) and buffer[4] = [0, 0, 0, 0]."
    },
    {
      name: "find_leaf(Node *node, int key)",
      signature: "Node *find_leaf(Node *node, int key);",
      purpose: "Traverses internal routing nodes downward from the root to locate the target leaf that should contain or host the search key.",
      timeComplexity: "O(h * ORDER) = O(log₄ n)",
      spaceComplexity: "O(1) iterative stack space",
      pseudocode: `function find_leaf(node, key):
    while not node.is_leaf:
        i = 0
        while i < node.num_keys and key >= node.keys[i]:
            i = i + 1
        node = node.children[i]
    return node`,
      explanation: "Iterates through routing keys in each internal node. In Order 4, binary search or linear scan tests at most 3 separators per level. Since height h <= ceil(log_m n), the descent takes logarithmic time.",
      workedExample: "With root keys [20], searching for key 25 compares 25 >= 20 (true) and descends to children[1] (Leaf [20, 40])."
    },
    {
      name: "tree_search(Node *root, int key)",
      signature: "int tree_search(Node *root, int key);",
      purpose: "Performs point lookup exclusively inside the persisted B+ Tree, bypassing the active in-memory buffer.",
      timeComplexity: "O(log₄ n) + O(MAX_KEYS) = O(log n)",
      spaceComplexity: "O(1)",
      pseudocode: `function tree_search(root, key):
    leaf = find_leaf(root, key)
    for i from 0 to leaf.num_keys - 1:
        if leaf.keys[i] == key:
            return 1 // FOUND
    return 0 // NOT FOUND`,
      explanation: "Calls find_leaf() to navigate down to the proper leaf, then inspects up to 3 keys inside that leaf. Returns 1 on match, 0 on failure.",
      workedExample: "Searching for 40 in Leaf [20, 40] compares 20 (no), then 40 (match) -> returns 1."
    },
    {
      name: "insert_into_leaf(Node *leaf, int key)",
      signature: "void insert_into_leaf(Node *leaf, int key);",
      purpose: "Inserts a key into a non-full leaf node, shifting existing keys rightward to maintain sorted order.",
      timeComplexity: "O(MAX_KEYS) = O(1)",
      spaceComplexity: "O(1)",
      pseudocode: `function insert_into_leaf(leaf, key):
    i = leaf.num_keys - 1
    while i >= 0 and leaf.keys[i] > key:
        leaf.keys[i + 1] = leaf.keys[i]
        i = i - 1
    leaf.keys[i + 1] = key
    leaf.num_keys = leaf.num_keys + 1`,
      explanation: "Standard insertion sort step within an in-memory array of at most 3 elements. Moves elements greater than key one index up.",
      workedExample: "Leaf has [5, 20]. Inserting 10 shifts 20 rightward -> Leaf becomes [5, 10, 20]."
    },
    {
      name: "split_leaf(HybridBPlusTree *t, Node *leaf, int key)",
      signature: "void split_leaf(HybridBPlusTree *t, Node *leaf, int key);",
      purpose: "Handles overflow when inserting into a full leaf node by creating a new leaf, copying the median key up to parent, and linking the sibling leaves.",
      timeComplexity: "O(1) node allocation + O(log n) parent insertion",
      spaceComplexity: "O(1) auxiliary temp array of size 4",
      pseudocode: `function split_leaf(t, leaf, key):
    temp = merge_sorted(leaf.keys, key) // 4 keys
    new_leaf = create_node(is_leaf = 1)
    split_point = 2 // (MAX_KEYS + 1) / 2
    leaf.keys = temp[0 .. split_point - 1]
    new_leaf.keys = temp[split_point .. 3]
    new_leaf.next = leaf.next
    leaf.next = new_leaf
    new_leaf.parent = leaf.parent
    insert_into_parent(t, leaf, new_leaf.keys[0], new_leaf) // COPY UP`,
      explanation: "Leaves retain all data items. The first key of the new right leaf (new_leaf.keys[0]) is COPIED UP to the parent node as the routing separator.",
      workedExample: "Leaf [5, 10, 20] overflowed by 40 -> Left leaf retains [5, 10], right leaf gets [20, 40]. Separator 20 is copied up."
    },
    {
      name: "split_internal(HybridBPlusTree *t, Node *node, int key, Node *right_child)",
      signature: "void split_internal(HybridBPlusTree *t, Node *node, int key, Node *right_child);",
      purpose: "Splits an overfull internal routing node. Unlike leaf splits, the median routing key MOVES UP to parent and is NOT duplicated in children.",
      timeComplexity: "O(1) split + O(log n) recursive parent split",
      spaceComplexity: "O(1) temp array for 4 keys and 5 pointers",
      pseudocode: `function split_internal(t, node, key, right_child):
    temp_keys, temp_children = merge(node, key, right_child)
    mid = total / 2
    mid_key = temp_keys[mid] // MOVES UP
    node.keys = temp_keys[0 .. mid - 1]
    new_node = create_node(is_leaf = 0)
    new_node.keys = temp_keys[mid + 1 .. total - 1]
    insert_into_parent(t, node, mid_key, new_node)`,
      explanation: "Internal nodes only route traffic; they do not store records. The middle separator moves entirely out of the level up into the parent.",
      workedExample: "Internal node with [10, 20, 30] receives 40. Mid-key 20 moves up to the parent, leaving [10] in left and [30, 40] in right."
    },
    {
      name: "insert_into_parent(HybridBPlusTree *t, Node *left, int key, Node *right)",
      signature: "void insert_into_parent(HybridBPlusTree *t, Node *left, int key, Node *right);",
      purpose: "Propagates a routing key up into the parent node, creating a brand new root if the overflowing node was already the root.",
      timeComplexity: "O(log₄ n) worst case if cascading splits occur to root",
      spaceComplexity: "O(1)",
      pseudocode: `function insert_into_parent(t, left, key, right):
    parent = left.parent
    if parent == NULL:
        new_root = create_node(is_leaf = 0)
        new_root.keys[0] = key
        new_root.children[0] = left
        new_root.children[1] = right
        left.parent = new_root
        right.parent = new_root
        t.root = new_root
        return
    if parent.num_keys < MAX_KEYS:
        insert_sorted(parent, key, right)
    else:
        split_internal(t, parent, key, right)`,
      explanation: "This is the ONLY mechanism by which a B+ Tree increases in height. When root splits, height increases by 1 uniformly across all branches.",
      workedExample: "Initial leaf splits into Leaf #1 and Leaf #2. Since parent was NULL, new root #3 is created with key 20 pointing to both leaves."
    },
    {
      name: "tree_insert(HybridBPlusTree *t, int key)",
      signature: "void tree_insert(HybridBPlusTree *t, int key);",
      purpose: "Inserts a single key directly into the B+ Tree structure, bypassing the buffer completely.",
      timeComplexity: "O(log₄ n) amortized",
      spaceComplexity: "O(1)",
      pseudocode: `function tree_insert(t, key):
    leaf = find_leaf(t.root, key)
    if leaf.num_keys < MAX_KEYS:
        insert_into_leaf(leaf, key)
    else:
        split_leaf(t, leaf, key)`,
      explanation: "Used during buffer flushing and directly in conventional B+ Tree benchmarking comparisons.",
      workedExample: "Inserts key 15 into tree by locating leaf [10, 20] and calling insert_into_leaf()."
    },
    {
      name: "flush_buffer(HybridBPlusTree *t)",
      signature: "void flush_buffer(HybridBPlusTree *t);",
      purpose: "Sorts all pending keys in the 4-slot buffer using qsort() and merges them in ascending order into the tree, resetting buffer_count to 0.",
      timeComplexity: "O(B log B + B * log n)",
      spaceComplexity: "O(1)",
      pseudocode: `function flush_buffer(t):
    if t.buffer_count == 0: return
    qsort(t.buffer, t.buffer_count, sizeof(int), cmp_int)
    for i from 0 to t.buffer_count - 1:
        tree_insert(t, t.buffer[i])
    t.buffer_count = 0`,
      explanation: "Sorting first guarantees each subsequent tree insert lands at or to the right of the previous key, dramatically improving CPU cache line locality.",
      workedExample: "Buffer has [20, 5, 40, 10]. qsort sorts to [5, 10, 20, 40]. Each key is inserted in order, then buffer_count becomes 0."
    },
    {
      name: "hybrid_insert(HybridBPlusTree *t, int key)",
      signature: "void hybrid_insert(HybridBPlusTree *t, int key);",
      purpose: "Appends incoming key to the in-memory buffer. Automatically triggers flush_buffer() when buffer reaches capacity 4.",
      timeComplexity: "O(1) buffer append; O((B log B + B log n)/B) = O(log n) amortized",
      spaceComplexity: "O(B) buffer storage",
      pseudocode: `function hybrid_insert(t, key):
    t.buffer[t.buffer_count] = key
    t.buffer_count = t.buffer_count + 1
    if t.buffer_count == BUFFER_SIZE:
        flush_buffer(t)`,
      explanation: "Three out of every four insertions are pure O(1) memory writes. The fourth insertion triggers the batch flush.",
      workedExample: "Keys 1, 2, 3 take O(1) appends. Key 4 fills buffer (4/4) and executes flush_buffer()."
    },
    {
      name: "hybrid_search(HybridBPlusTree *t, int key)",
      signature: "int hybrid_search(HybridBPlusTree *t, int key);",
      purpose: "Dual-layer point lookup: first scans the 4-slot pending buffer, and if not present, traverses the B+ Tree from root.",
      timeComplexity: "O(B + log₄ n) = O(log n)",
      spaceComplexity: "O(1)",
      pseudocode: `function hybrid_search(t, key):
    for i from 0 to t.buffer_count - 1:
        if t.buffer[i] == key:
            return 1 // FOUND in RAM buffer
    return tree_search(t.root, key)`,
      explanation: "Ensures fresh, uncommitted writes in the buffer are immediately discoverable without forcing an early flush.",
      workedExample: "Key 40 was just inserted and sits in buffer[3]. hybrid_search(40) finds it in slot 3 and returns 1 immediately."
    },
    {
      name: "hybrid_range_query(HybridBPlusTree *t, int low, int high)",
      signature: "void hybrid_range_query(HybridBPlusTree *t, int low, int high);",
      purpose: "Flushes buffer to ensure completeness, finds the starting leaf for low, and scans rightward along leaf next pointers.",
      timeComplexity: "O(B log B + B log n + log n + k) = O(log n + k)",
      spaceComplexity: "O(1) beyond result list of k keys",
      pseudocode: `function hybrid_range_query(t, low, high):
    flush_buffer(t) // Ensure all keys are in leaves
    leaf = find_leaf(t.root, low)
    while leaf != NULL:
        for i from 0 to leaf.num_keys - 1:
            if leaf.keys[i] >= low and leaf.keys[i] <= high:
                emit(leaf.keys[i])
            if leaf.keys[i] > high:
                return
        leaf = leaf.next`,
      explanation: "Flushes first, descends to lower-bound leaf in O(log n), then walks leaf->next pointers without revisiting internal routing nodes.",
      workedExample: "Range [15, 45] over lecture stream flushes buffer, finds Leaf [10, 12, 15], then walks forward across leaves outputting 15, 20, 25, 30, 40, 45."
    },
    {
      name: "print_tree(Node *node, int depth)",
      signature: "void print_tree(Node *node, int depth);",
      purpose: "Recursively prints the multi-way tree hierarchy with indentation representing tree level.",
      timeComplexity: "O(N) where N is total nodes",
      spaceComplexity: "O(h) recursion stack",
      pseudocode: `function print_tree(node, depth):
    if node == NULL: return
    print_indent(depth)
    print_keys(node)
    if not node.is_leaf:
        for i from 0 to node.num_keys:
            print_tree(node.children[i], depth + 1)`,
      explanation: "Pre-order recursive depth traversal formatting output for terminal inspection.",
      workedExample: "Displays 'Node [20]' followed by indented '  Leaf [5 10]' and '  Leaf [20 40]'."
    },
    {
      name: "read_integer(const char *prompt, int *result)",
      signature: "int read_integer(const char *prompt, int *result);",
      purpose: "Robust console parser that handles buffer overflows, rejects non-numeric input, and validates 32-bit INT boundaries.",
      timeComplexity: "O(L) where L is input line length",
      spaceComplexity: "O(1) 128-byte stack buffer",
      pseudocode: `function read_integer(prompt, result):
    print(prompt)
    read_line_into(line, 128)
    if invalid_or_overflow: return -1
    value = strtol(line, &end, 10)
    if end == line or trailing_garbage: return -1
    *result = value
    return 1`,
      explanation: "Protects the CLI application against string injection, empty returns, and numeric overflows.",
      workedExample: "Rejects 'abc', '10000000000000', or trailing text '42xyz'."
    },
    {
      name: "destroy_nodes(Node *node)",
      signature: "void destroy_nodes(Node *node);",
      purpose: "Recursively frees all dynamically allocated nodes in the tree using post-order traversal to prevent memory leaks.",
      timeComplexity: "O(N) where N is total nodes",
      spaceComplexity: "O(h) call stack depth",
      pseudocode: `function destroy_nodes(node):
    if node == NULL: return
    if not node.is_leaf:
        for i from 0 to node.num_keys:
            destroy_nodes(node.children[i])
    free(node)`,
      explanation: "Post-order deallocation ensures children are destroyed before their parent pointer is freed.",
      workedExample: "Frees Leaf #1, Leaf #2, then parent Root #3, guaranteeing zero orphaned heap memory."
    },
    {
      name: "main() (Original Interactive Program)",
      signature: "int main(void);",
      purpose: "Coordinates interactive menu loop, prompt parsing, duplicate rejection, and operations dispatch.",
      timeComplexity: "O(K * log n) over K operations",
      spaceComplexity: "O(n) heap memory for tree",
      pseudocode: `function main():
    tree = create_tree()
    loop:
        display_menu()
        choice = read_integer()
        dispatch(choice)
    destroy_nodes(tree.root)
    free(tree)`,
      explanation: "Demonstrates full lifecycle of the student's C program. Checks duplicates via hybrid_search() before inserting.",
      workedExample: "Prompts user: 1. Insert, 2. Search, 3. Range, 4. Display, 5. Flush, 6. Exit."
    }
  ];

  const activeFunc = functionsData[activeFuncIndex];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-cyber-darker border border-cyber-border rounded-xl p-5 shadow-lg">
        <h2 className="text-xl font-bold text-cyber-text flex items-center gap-2">
          <BookOpen className="w-5 h-5 text-cyan-400" />
          <span>Algorithm and Mathematical Complexity Analysis</span>
        </h2>
        <p className="mt-1 text-xs text-cyber-light leading-relaxed">
          Detailed pedagogical breakdown of all 17 functions from the student C codebase, complete with derivations,
          pseudocode, worked examples, and asymptotic space/time complexity bounds.
        </p>
      </div>

      {/* Mathematical Derivations & Theoretical Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-cyber-darker border border-cyber-border rounded-xl p-5 shadow-lg">
          <h3 className="font-bold text-sm text-cyan-300 font-mono flex items-center gap-2 mb-2">
            <Calculator className="w-4 h-4 text-cyan-400" />
            Tree Height & Fanout Derivation
          </h3>
          <p className="text-xs text-cyber-light leading-relaxed">
            In an Order-M B+ Tree (here <strong>M = 4</strong>):
          </p>
          <ul className="mt-2 space-y-1.5 text-xs text-cyber-muted font-mono">
            <li>• Maximum keys per node = <code className="text-teal-400">M - 1 = 3</code></li>
            <li>• Minimum leaf keys = <code className="text-teal-400">ceil((M+1)/2) = 2</code> (except root)</li>
            <li>• Maximum children per internal node = <code className="text-teal-400">M = 4</code></li>
            <li>• Minimum children per internal node = <code className="text-teal-400">ceil(M/2) = 2</code></li>
            <li>• Maximum keys at height h: <code className="text-cyan-300">N_max = M^h - 1</code></li>
            <li>• Tree Height bound: <code className="text-amber-400 font-bold">h ≤ ceil(log_(M/2) (N/2)) + 1</code></li>
          </ul>
        </div>

        <div className="bg-cyber-darker border border-cyber-border rounded-xl p-5 shadow-lg">
          <h3 className="font-bold text-sm text-teal-300 font-mono flex items-center gap-2 mb-2">
            <Calculator className="w-4 h-4 text-teal-400" />
            Amortized Buffer Insertion Cost
          </h3>
          <div className="text-xs text-cyber-light leading-relaxed space-y-2">
            <p>
              Let buffer capacity be <strong>B = 4</strong>. Over B consecutive insertions:
            </p>
            <div className="p-2.5 rounded bg-cyber-darkest font-mono text-[11px] text-teal-300 border border-cyber-border">
              Total Work for B keys = (B - 1) * O(1) + [ O(B log B) + B * O(log n) ]
            </div>
            <p className="text-cyber-muted text-[11px]">
              Dividing by B yields amortized cost per key:
              <br />
              <strong className="text-cyan-400 font-mono">Cost_amortized = O(1) + O(log B) + O(log n) = O(log n)</strong>
            </p>
            <p className="text-[11px] text-amber-400/90 font-mono">
              Note: Duplicate checking at menu level adds O(log n) lookup before buffering. Complete insertion is NOT O(1).
            </p>
          </div>
        </div>
      </div>

      {/* Complexity Summary Master Table */}
      <div className="bg-cyber-darker border border-cyber-border rounded-xl p-5 shadow-lg">
        <h3 className="font-semibold text-cyber-text text-sm flex items-center gap-2 mb-3">
          <Table className="w-4 h-4 text-cyan-400" />
          <span>Comprehensive Complexity Summary Table</span>
        </h3>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs font-mono border-collapse">
            <thead>
              <tr className="border-b border-cyber-border bg-cyber-dark">
                <th className="py-2.5 px-3 text-cyan-400 font-bold">Operation / Function</th>
                <th className="py-2.5 px-3 text-teal-400 font-bold">Best Case</th>
                <th className="py-2.5 px-3 text-amber-400 font-bold">Worst Case</th>
                <th className="py-2.5 px-3 text-cyber-light font-bold">Space</th>
                <th className="py-2.5 px-3 text-cyber-muted font-bold">Structural Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-cyber-border/60">
              <tr className="hover:bg-cyber-dark/40">
                <td className="py-2 px-3 font-semibold text-cyber-text">Buffer Append</td>
                <td className="py-2 px-3 text-teal-400">O(1)</td>
                <td className="py-2 px-3 text-teal-400">O(1)</td>
                <td className="py-2 px-3">O(B)</td>
                <td className="py-2 px-3 text-cyber-muted">Direct array write</td>
              </tr>
              <tr className="hover:bg-cyber-dark/40">
                <td className="py-2 px-3 font-semibold text-cyber-text">Buffer Flush (qsort + merge)</td>
                <td className="py-2 px-3 text-cyan-400">O(B log B)</td>
                <td className="py-2 px-3 text-rose-400">O(B log B + B log n)</td>
                <td className="py-2 px-3">O(1)</td>
                <td className="py-2 px-3 text-cyber-muted">Batch sorted tree insert</td>
              </tr>
              <tr className="hover:bg-cyber-dark/40">
                <td className="py-2 px-3 font-semibold text-cyber-text">Hybrid Insert (Amortized)</td>
                <td className="py-2 px-3 text-teal-400">O(1)</td>
                <td className="py-2 px-3 text-amber-400">O(log n)</td>
                <td className="py-2 px-3">O(1)</td>
                <td className="py-2 px-3 text-cyber-muted">1 flush every 4 inserts</td>
              </tr>
              <tr className="hover:bg-cyber-dark/40">
                <td className="py-2 px-3 font-semibold text-cyber-text">Point Search (hybrid_search)</td>
                <td className="py-2 px-3 text-teal-400">O(1) (found in buffer)</td>
                <td className="py-2 px-3 text-amber-400">O(B + log₄ n)</td>
                <td className="py-2 px-3">O(1)</td>
                <td className="py-2 px-3 text-cyber-muted">Buffer scan then root descent</td>
              </tr>
              <tr className="hover:bg-cyber-dark/40">
                <td className="py-2 px-3 font-semibold text-cyber-text">Range Query (hybrid_range)</td>
                <td className="py-2 px-3 text-cyan-400">O(log n)</td>
                <td className="py-2 px-3 text-rose-400">O(log n + k)</td>
                <td className="py-2 px-3">O(k)</td>
                <td className="py-2 px-3 text-cyber-muted">Flushes, finds leaf, sweeps next</td>
              </tr>
              <tr className="hover:bg-cyber-dark/40">
                <td className="py-2 px-3 font-semibold text-cyber-text">Leaf Split (split_leaf)</td>
                <td className="py-2 px-3 text-amber-400">O(1)</td>
                <td className="py-2 px-3 text-rose-400">O(log n) (cascade to root)</td>
                <td className="py-2 px-3">O(1)</td>
                <td className="py-2 px-3 text-cyber-muted">COPY UP to parent; link siblings</td>
              </tr>
              <tr className="hover:bg-cyber-dark/40">
                <td className="py-2 px-3 font-semibold text-cyber-text">Internal Split (split_internal)</td>
                <td className="py-2 px-3 text-amber-400">O(1)</td>
                <td className="py-2 px-3 text-rose-400">O(log n) (new root)</td>
                <td className="py-2 px-3">O(1)</td>
                <td className="py-2 px-3 text-cyber-muted">MOVE UP to parent; routing only</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Function Explorer Interactive Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Function selector list */}
        <div className="lg:col-span-4 bg-cyber-darker border border-cyber-border rounded-xl p-4 shadow-lg h-[650px] overflow-y-auto space-y-1">
          <div className="text-[11px] font-mono uppercase text-cyber-muted tracking-wider font-semibold px-2 mb-2">
            C Codebase Functions (17 Total)
          </div>
          {functionsData.map((f, idx) => {
            const isSelected = activeFuncIndex === idx;
            return (
              <button
                key={idx}
                onClick={() => setActiveFuncIndex(idx)}
                className={`w-full text-left px-3 py-2 rounded-lg text-xs font-mono transition-all flex items-center justify-between ${
                  isSelected
                    ? 'bg-cyan-950/80 border border-cyan-700 text-cyan-300 shadow-sm'
                    : 'text-cyber-light hover:bg-cyber-dark hover:text-cyber-text'
                }`}
              >
                <span className="truncate">{idx + 1}. {f.name.split('(')[0]}()</span>
                <span className="text-[10px] text-teal-400 shrink-0 ml-1">{f.timeComplexity.split('=')[0].trim()}</span>
              </button>
            );
          })}
        </div>

        {/* Function Deep-Dive Inspector */}
        <div className="lg:col-span-8 bg-cyber-darker border border-cyber-border rounded-xl p-5 shadow-lg flex flex-col justify-between h-[650px] overflow-y-auto">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-cyber-border/60 pb-3 mb-4">
              <div>
                <span className="text-xs font-mono text-cyan-400 uppercase tracking-widest block">
                  Function Analysis #{activeFuncIndex + 1}
                </span>
                <h3 className="text-lg font-bold font-mono text-cyber-text mt-0.5">
                  {activeFunc.name}
                </h3>
              </div>

              <div className="flex items-center space-x-2 text-xs font-mono">
                <span className="px-2.5 py-1 rounded bg-teal-950 border border-teal-800 text-teal-300">
                  Time: {activeFunc.timeComplexity}
                </span>
                <span className="px-2.5 py-1 rounded bg-cyber-darkest border border-cyber-border text-cyan-300">
                  Space: {activeFunc.spaceComplexity}
                </span>
              </div>
            </div>

            {/* Purpose */}
            <div className="mb-4">
              <span className="text-xs font-mono font-bold text-cyber-muted uppercase tracking-wider block mb-1">
                Function Purpose:
              </span>
              <p className="text-xs text-cyber-light leading-relaxed">
                {activeFunc.purpose}
              </p>
            </div>

            {/* Pseudocode Block */}
            <div className="mb-4">
              <span className="text-xs font-mono font-bold text-cyber-muted uppercase tracking-wider block mb-1 flex items-center gap-1.5">
                <Code2 className="w-3.5 h-3.5 text-cyan-400" />
                Algorithm Pseudocode:
              </span>
              <div className="p-3.5 rounded-lg bg-black/70 border border-cyber-border font-mono text-xs text-cyan-300 overflow-x-auto">
                <pre>{activeFunc.pseudocode}</pre>
              </div>
            </div>

            {/* Explanation */}
            <div className="mb-4">
              <span className="text-xs font-mono font-bold text-cyber-muted uppercase tracking-wider block mb-1">
                Step-by-Step Implementation Mechanism:
              </span>
              <p className="text-xs text-cyber-light leading-relaxed">
                {activeFunc.explanation}
              </p>
            </div>
          </div>

          {/* Worked Example */}
          <div className="p-3 rounded-lg bg-cyber-dark/80 border border-cyber-border/80 text-xs font-mono">
            <span className="text-teal-400 font-bold block mb-1">Worked Execution Example:</span>
            <span className="text-cyber-light">{activeFunc.workedExample}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
