"""Count source-mesh components and write a report in Blender's Text Editor."""
from collections import Counter

import bpy

obj = bpy.context.active_object
if obj is None or obj.type != "MESH" or obj.mode != "OBJECT":
    raise ValueError("Select a mesh in Object Mode and run the script again.")

mesh = obj.data
face_sides = Counter(len(face.vertices) for face in mesh.polygons)
faces_per_edge = Counter(edge for face in mesh.polygons for edge in face.edge_keys)
edge_usage = Counter(faces_per_edge[edge.key] for edge in mesh.edges)
mesh.calc_loop_triangles()

lines = [
    f"Source mesh: {obj.name} (before modifiers)",
    f"{len(mesh.vertices)} vertices, {len(mesh.edges)} edges, {len(mesh.polygons)} faces",
    f"{face_sides[3]} tris, {face_sides[4]} quads, "
    f"{sum(count for sides, count in face_sides.items() if sides > 4)} n-gons",
    f"{len(mesh.loop_triangles)} triangles after tessellation",
    f"{edge_usage[1]} boundary edges (one face). An open edge may be intentional.",
    f"{edge_usage[0]} loose edges and "
    f"{sum(count for usage, count in edge_usage.items() if usage > 2)} edges shared by 3+ faces",
    "UV maps: " + (", ".join(layer.name for layer in mesh.uv_layers) or "none"),
]
if mesh.uv_layers.active:
    lines.append(f"Active UV map: {mesh.uv_layers.active.name}")

report = next((text for text in bpy.data.texts if text.get("rp_mesh_report")), None)
if report is None:
    report = bpy.data.texts.new("Rough Pass Mesh Report")
    report["rp_mesh_report"] = True
report.clear()
report.write("\n".join(lines) + "\n")
print(f"Open {report.name!r} in the Text Editor.")
