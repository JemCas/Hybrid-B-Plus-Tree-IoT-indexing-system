import ctypes
import json
import os

def test_binding():
    dll_path = os.path.abspath('c_engine/hybrid_bplus_tree.dll')
    c_lib = ctypes.CDLL(dll_path)

    c_lib.create_tree.restype = ctypes.c_void_p
    c_lib.hybrid_insert.argtypes = [ctypes.c_void_p, ctypes.c_int, ctypes.c_void_p]
    c_lib.hybrid_insert.restype = ctypes.c_int
    c_lib.export_tree_json.argtypes = [ctypes.c_void_p]
    c_lib.export_tree_json.restype = ctypes.c_char_p
    c_lib.free_json_string.argtypes = [ctypes.c_char_p]
    c_lib.destroy_tree.argtypes = [ctypes.c_void_p]

    tree = c_lib.create_tree()
    print("Tree created at:", hex(tree))

    # Insert 10, 20, 5, 40
    for x in [10, 20, 5, 40]:
        res = c_lib.hybrid_insert(tree, x, None)
        print(f"Inserted {x}, buffer flush status: {res}")

    raw_json = c_lib.export_tree_json(tree)
    data = json.loads(raw_json.decode('utf-8'))
    print("Tree JSON parsed successfully!")
    print(f"Root ID: {data['root_id']}, Height: {data['height']}, Total keys: {data['total_keys']}")
    for n in data['nodes']:
        print(f"  Node {n['id']} (Leaf: {n['is_leaf']}, Level: {n['level']}): keys={n['keys']}, parent={n['parent_id']}, next={n['next_id']}")

    # Let's test search
    c_lib.hybrid_search.argtypes = [ctypes.c_void_p, ctypes.c_int]
    c_lib.hybrid_search.restype = ctypes.c_int
    print("Search 20:", c_lib.hybrid_search(tree, 20))
    print("Search 99:", c_lib.hybrid_search(tree, 99))

    # Don't call free_json_string on ctypes.c_char_p if python converted it to bytes!
    # Note: When restype is c_char_p, ctypes auto-converts to bytes and loses the original pointer.
    # We should define export_tree_json restype as ctypes.c_void_p or c_char_p properly.
    c_lib.destroy_tree(tree)
    print("Tree destroyed successfully!")

if __name__ == '__main__':
    test_binding()
