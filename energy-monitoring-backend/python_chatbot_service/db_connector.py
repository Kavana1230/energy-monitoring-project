import pymysql
import os
from dotenv import load_dotenv

load_dotenv() # Load environment variables from .env file

def get_db_connection():
    """Establishes and returns a connection to the MySQL database."""
    try:
        connection = pymysql.connect(
            host=os.getenv('DB_HOST'),
            user=os.getenv('DB_USER'),
            password=os.getenv('DB_PASSWORD'),
            database=os.getenv('DB_NAME'),
            cursorclass=pymysql.cursors.DictCursor # To get results as dictionaries
        )
        return connection
    except pymysql.Error as e:
        print(f"Error connecting to MySQL: {e}")
        return None

def fetch_ems_data():
    """Fetches data from your EMS database and returns it as a list of dictionaries.
    This function is primarily for demonstration/debugging if you need raw data,
    as rag_processor now uses SQLDatabaseLoader directly.
    """
    connection = get_db_connection()
    if connection is None:
        return []

    data = []
    try:
        with connection.cursor() as cursor:
            # Example: Fetching from 'meter' table
            sql = "SELECT id, asset_id, machine_name FROM meter LIMIT 10" # Example query
            cursor.execute(sql)
            result = cursor.fetchall()
            data = result
    except Exception as e:
        print(f"Error fetching data: {e}")
    finally:
        connection.close()
    return data

if __name__ == '__main__':
    # Example usage:
    print("Testing db_connector.py...")
    ems_data = fetch_ems_data()
    if ems_data:
        print(f"Fetched {len(ems_data)} records from EMS database (example query).")
        for row in ems_data[:2]: # Print first 2 rows as example
            print(row)
    else:
        print("No data fetched or error occurred.")