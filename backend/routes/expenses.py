from flask import Blueprint, request, jsonify
from db import expenses_collection, groups_collection
from bson import ObjectId
from datetime import datetime, timezone

expenses_bp = Blueprint("expenses", __name__)


def serialize_expense(expense):
    expense["_id"] = str(expense["_id"])
    expense["group_id"] = str(expense["group_id"])
    return expense


@expenses_bp.route("/expenses/<group_id>", methods=["GET"])
def get_expenses(group_id):
    try:
        oid = ObjectId(group_id)
    except Exception:
        return jsonify({"error": "Invalid group ID"}), 400

    expenses = list(
        expenses_collection.find({"group_id": oid}).sort("date", -1)
    )
    return jsonify([serialize_expense(e) for e in expenses])


@expenses_bp.route("/expenses", methods=["POST"])
def add_expense():
    data = request.get_json()
    title = data.get("title", "").strip()
    amount = data.get("amount")
    paid_by = data.get("paid_by", "").strip()
    group_id = data.get("group_id", "").strip()

    if not title:
        return jsonify({"error": "Title is required"}), 400
    if not amount or float(amount) <= 0:
        return jsonify({"error": "Valid amount is required"}), 400
    if not paid_by:
        return jsonify({"error": "paid_by is required"}), 400
    if not group_id:
        return jsonify({"error": "group_id is required"}), 400

    try:
        gid = ObjectId(group_id)
    except Exception:
        return jsonify({"error": "Invalid group ID"}), 400

    group = groups_collection.find_one({"_id": gid})
    if not group:
        return jsonify({"error": "Group not found"}), 404

    expense = {
        "title": title,
        "amount": float(amount),
        "paid_by": paid_by,
        "group_id": gid,
        "split_among": group["members"],
        "date": datetime.now(timezone.utc).isoformat(),
        "settled": False,
    }
    result = expenses_collection.insert_one(expense)
    expense["_id"] = str(result.inserted_id)
    expense["group_id"] = str(expense["group_id"])
    return jsonify(expense), 201


@expenses_bp.route("/expenses/<expense_id>", methods=["PUT"])
def settle_expense(expense_id):
    try:
        oid = ObjectId(expense_id)
    except Exception:
        return jsonify({"error": "Invalid expense ID"}), 400

    result = expenses_collection.update_one(
        {"_id": oid}, {"$set": {"settled": True}}
    )
    if result.matched_count == 0:
        return jsonify({"error": "Expense not found"}), 404

    return jsonify({"message": "Expense marked as settled"})


@expenses_bp.route("/expenses/<expense_id>", methods=["DELETE"])
def delete_expense(expense_id):
    try:
        oid = ObjectId(expense_id)
    except Exception:
        return jsonify({"error": "Invalid expense ID"}), 400

    result = expenses_collection.delete_one({"_id": oid})
    if result.deleted_count == 0:
        return jsonify({"error": "Expense not found"}), 404

    return jsonify({"message": "Expense deleted successfully"})
