import pymysql
import os
from dotenv import load_dotenv

load_dotenv()

db_host = os.getenv('DB_HOST')
db_user = os.getenv('DB_USER')
db_password = os.getenv('DB_PASSWORD') # This will be an empty string if nothing after '='
db_name = os.getenv('DB_NAME')
db_port = int(os.getenv('DB_PORT', '3306'))

print(f"Testing connection with:")
print(f"  Host: {db_host}")
print(f"  User: {db_user}")
print(f"  Password: '{db_password}' (Length: {len(db_password)})") # Check password length!
print(f"  DB Name: {db_name}")
print(f"  Port: {db_port}")

try:
    connection = pymysql.connect(
        host=db_host,
        user=db_user,
        password=db_password,
        database=db_name,
        port=db_port,
        cursorclass=pymysql.cursors.DictCursor
    )
    print("SUCCESS: Database connection established!")
    connection.close()
except pymysql.Error as e:
    print(f"ERROR: Failed to connect to database: {e}")
    import traceback
    traceback.print_exc()