import json
import requests
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import mysql.connector

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
#to connect docker
def db_connection(): 
    return mysql.connector.connect(
        host= "localhost",
        user= "lead_user",
        database= "lead_crm",
        password= "LeadPass@123",
    )
@app.get("/")
def display():
    return{
        "message":"Api is running"
    }
# --- Schemas ---
class LeadCreate(BaseModel):
    name: str
    phone: str
    purpose: str
@app.get("/leads")
def get_leads():
    conn = db_connection()
    cursor = conn.cursor(dictionary=True)
    cursor.execute("SELECT * FROM leads")
    leads = cursor.fetchall()
    cursor.close()
    conn.close()
    return {"leads": leads}
#chat gpt 
@app.post("/leads")
def save_lead_to_mysql(lead: LeadCreate):
    connection = db_connection()
    cursor = connection.cursor()

    query = """
        INSERT INTO leads (name, phone, purpose)
        VALUES (%s, %s, %s)
        """
    values = (
            lead.name,
            lead.phone,
            lead.purpose
        )
    cursor.execute(query, values)
    connection.commit()
    cursor.close()
    connection.close()
    return {
            "message": "Lead saved successfully in Docker MySQL"
        }
@app.put("/leads/{phone}")
def update_lead(phone: str, lead: LeadCreate):
    connection = db_connection()
    cursor = connection.cursor()

    query = """
        UPDATE leads
        SET name = %s, purpose = %s
        WHERE phone = %s
        """
    values = (
        lead.name,
        lead.purpose,
        phone,
    )
    cursor.execute(query, values)
    connection.commit()

    cursor.close()
    connection.close()
    return {
        "message": "Lead updated successfully in Docker MySQL",
        "phone": phone,
    }
@app.delete("/leads/{phone}")
def delete_lead(phone: str):
    connection = db_connection()
    cursor = connection.cursor()

    query = "DELETE FROM leads WHERE phone = %s"
    cursor.execute(query, (phone.strip(),))
    connection.commit()

    cursor.close()
    connection.close()
    return {
        "message": "Lead deleted successfully from Docker MySQL",
        "phone": phone,
    }

import requests
import json

@app.get("/leads/{lead_id}/draft-message")
def draft_message(lead_id: int):

    connection = db_connection()
    cursor = connection.cursor(dictionary=True)

    cursor.execute(
        "SELECT * FROM leads WHERE id = %s",
        (lead_id,)
    )

    lead = cursor.fetchone()

    cursor.close()
    connection.close()
    prompt = f"""
    Generate a professional and friendly follow-up
    message for this customer.

    Customer Name: {lead['name']}
    Phone: {lead['phone']}
    Purpose: {lead['purpose']}
    Status: {lead.get('status', 'New')}

    Rules:
    1. Personalize the message.
    2. Keep it short.
    3. Do not invent any offers or prices.
    4. Make it suitable for WhatsApp.
    5. Return only the message.
    """

    response = requests.post(
        "http://localhost:11434/api/generate",
        json={
            "model": "llama3.2:3b",
            "prompt": prompt,
            "stream": False
        }
    )

    result = response.json()

    return {
        "lead_id": lead_id,
        "customer_name": lead["name"],
        "draft_message": result["response"]
    }
