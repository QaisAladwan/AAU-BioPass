"""Inspect the configured database without importing the web application."""
from sqlalchemy import inspect, text
from database import engine

with engine.connect() as conn:
    print("Driver:", engine.url.drivername)
    if engine.dialect.name in ("mysql", "mariadb"):
        print("Database, version:", conn.execute(text("SELECT DATABASE(), VERSION()")).one())
    else:
        print("Database:", engine.url.database)
    schema = inspect(conn)
    tables = schema.get_table_names()
    print("organizations present:", "organizations" in tables)
    for table in tables:
        for column in schema.get_columns(table):
            if column["name"] == "org_id":
                print(table, "org_id", "nullable:", column["nullable"], "default exists:", column["default"] is not None)
        for key in schema.get_foreign_keys(table):
            if key["referred_table"] == "organizations":
                print("Foreign key:", table, key["name"], key["constrained_columns"])
