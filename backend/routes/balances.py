from flask import Blueprint, jsonify
from db import expenses_collection
from bson import ObjectId
from collections import defaultdict

balances_bp = Blueprint("balances", __name__)


@balances_bp.route("/balances/<group_id>", methods=["GET"])
def get_balances(group_id):
    try:
        gid = ObjectId(group_id)
    except Exception:
        return jsonify({"error": "Invalid group ID"}), 400

    # Only consider unsettled expenses
    expenses = list(expenses_collection.find({"group_id": gid, "settled": False}))

    if not expenses:
        return jsonify([])

    # net[person] = positive means they are owed, negative means they owe
    net = defaultdict(float)

    for expense in expenses:
        amount = expense["amount"]
        paid_by = expense["paid_by"]
        split_among = expense["split_among"]

        if not split_among:
            continue

        share = amount / len(split_among)

        # Payer is credited the full amount
        net[paid_by] += amount

        # Each person (including payer) is debited their share
        for person in split_among:
            net[person] -= share

    # Simplify debts using a greedy two-pointer approach
    creditors = []  # (person, amount_owed_to_them)
    debtors = []    # (person, amount_they_owe)

    for person, balance in net.items():
        if balance > 0.005:
            creditors.append([person, round(balance, 2)])
        elif balance < -0.005:
            debtors.append([person, round(-balance, 2)])

    transactions = []
    i, j = 0, 0

    while i < len(debtors) and j < len(creditors):
        debtor, debt = debtors[i]
        creditor, credit = creditors[j]

        settled = min(debt, credit)
        transactions.append({
            "from": debtor,
            "to": creditor,
            "amount": round(settled, 2)
        })

        debtors[i][1] -= settled
        creditors[j][1] -= settled

        if debtors[i][1] < 0.005:
            i += 1
        if creditors[j][1] < 0.005:
            j += 1

    return jsonify(transactions)
