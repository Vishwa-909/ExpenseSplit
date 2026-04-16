from flask import Blueprint, request, jsonify
from db import groups_collection
from bson import ObjectId
from datetime import datetime, timezone

groups_bp = Blueprint("groups", __name__)


def serialize_group(group):
    group["_id"] = str(group["_id"])
    return group


@groups_bp.route("/groups", methods=["GET"])
def get_groups():
    groups = list(groups_collection.find().sort("created_at", -1))
    return jsonify([serialize_group(g) for g in groups])


@groups_bp.route("/groups", methods=["POST"])
def create_group():
    data = request.get_json()
    name = data.get("name", "").strip()
    members = [m.strip() for m in data.get("members", []) if m.strip()]

    if not name:
        return jsonify({"error": "Group name is required"}), 400
    if len(members) < 2:
        return jsonify({"error": "At least 2 members are required"}), 400

    group = {
        "name": name,
        "members": members,
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    result = groups_collection.insert_one(group)
    group["_id"] = str(result.inserted_id)
    return jsonify(group), 201


@groups_bp.route("/groups/<group_id>", methods=["GET"])
def get_group(group_id):
    try:
        group = groups_collection.find_one({"_id": ObjectId(group_id)})
    except Exception:
        return jsonify({"error": "Invalid group ID"}), 400

    if not group:
        return jsonify({"error": "Group not found"}), 404

    return jsonify(serialize_group(group))


@groups_bp.route("/groups/<group_id>", methods=["DELETE"])
def delete_group(group_id):
    try:
        result = groups_collection.delete_one({"_id": ObjectId(group_id)})
    except Exception:
        return jsonify({"error": "Invalid group ID"}), 400

    if result.deleted_count == 0:
        return jsonify({"error": "Group not found"}), 404

    return jsonify({"message": "Group deleted successfully"})
