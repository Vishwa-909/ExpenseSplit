import os
from flask import Flask
from flask_cors import CORS
from routes.groups import groups_bp
from routes.expenses import expenses_bp
from routes.balances import balances_bp

app = Flask(__name__)
CORS(app)

app.register_blueprint(groups_bp)
app.register_blueprint(expenses_bp)
app.register_blueprint(balances_bp)

if __name__ == "__main__":
    debug_mode = os.getenv("FLASK_DEBUG", "false").lower() == "true"
    app.run(debug=debug_mode, host='0.0.0.0', port=5000)
