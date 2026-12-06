from unittest import result

import mysql.connector
import json

from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
import os
import re
import tempfile
import fitz  # PyMuPDF
from docx import Document


BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
app = Flask(__name__)
CORS(app)

# ============================================================
# CONFIGURATION
# ============================================================

MAX_FILE_SIZE = 5 * 1024 * 1024  # 5 MB

ALLOWED_EXTENSIONS = {"pdf", "docx"}



# ============================================================
# MYSQL DATABASE CONFIGURATION
# ============================================================

DB_CONFIG = {
    "host": "localhost",
    "user": "root",
    "password": "Saksenaji@2026",
    "database": "ai_resume_analyzer"
}


def get_db_connection():
    return mysql.connector.connect(**DB_CONFIG)



# ============================================================
# JOB ROLE PROFILES
# ============================================================

ROLE_PROFILES = {

    "backend-developer": {
        "name": "Backend Developer",
        "skills": [
            "Python",
            "Flask",
            "Django",
            "Node.js",
            "Express.js",
            "SQL",
            "MySQL",
            "PostgreSQL",
            "MongoDB",
            "REST API",
            "Git",
            "GitHub"
        ]
    },

    "frontend-developer": {
        "name": "Frontend Developer",
        "skills": [
            "HTML",
            "CSS",
            "JavaScript",
            "React.js",
            "Bootstrap",
            "Tailwind CSS",
            "Git",
            "GitHub",
            "REST API",
            "Responsive Design"
        ]
    },

    "full-stack-developer": {
        "name": "Full Stack Developer",
        "skills": [
            "HTML",
            "CSS",
            "JavaScript",
            "React.js",
            "Python",
            "Flask",
            "Node.js",
            "Express.js",
            "SQL",
            "MongoDB",
            "REST API",
            "Git",
            "GitHub"
        ]
    },

    "python-developer": {
        "name": "Python Developer",
        "skills": [
            "Python",
            "Flask",
            "Django",
            "FastAPI",
            "SQL",
            "MySQL",
            "PostgreSQL",
            "REST API",
            "Git",
            "OOP",
            "Pandas",
            "NumPy"
        ]
    },

    "data-analyst": {
        "name": "Data Analyst",
        "skills": [
            "Python",
            "SQL",
            "MS Excel",
            "Pandas",
            "NumPy",
            "Power BI",
            "Tableau",
            "Statistics",
            "Data Visualization",
            "Matplotlib"
        ]
    },

    "machine-learning-engineer": {
        "name": "Machine Learning Engineer",
        "skills": [
            "Python",
            "NumPy",
            "Pandas",
            "Scikit-learn",
            "Machine Learning",
            "Statistics",
            "TensorFlow",
            "PyTorch",
            "Matplotlib",
            "SQL",
            "Git"
        ]
    }
}


# ============================================================
# SKILL ALIASES
# ============================================================

SKILL_ALIASES = {

    "javascript": [
        "javascript",
        "js"
    ],

    "react.js": [
        "react.js",
        "react"
    ],

    "node.js": [
        "node.js",
        "nodejs",
        "node"
    ],

    "express.js": [
        "express.js",
        "express"
    ],

    "tailwind css": [
        "tailwind css",
        "tailwind"
    ],

    "rest api": [
        "rest api",
        "restful api",
        "rest"
    ],

    "responsive design": [
        "responsive design",
        "responsive web design"
    ],

    "scikit-learn": [
        "scikit-learn",
        "sklearn"
    ],

    "machine learning": [
        "machine learning",
        "machine-learning",
        "ml"
    ],

    "ms excel": [
        "ms excel",
        "microsoft excel",
        "excel"
    ],

    "power bi": [
        "power bi",
        "powerbi"
    ],

    "data visualization": [
        "data visualization",
        "data visualisation"
    ]
}


# ============================================================
# HELPER FUNCTIONS
# ============================================================

def allowed_file(filename):

    if not filename:
        return False

    extension = filename.rsplit(".", 1)[-1].lower()

    return extension in ALLOWED_EXTENSIONS


def extract_pdf_text(file_path):

    text = ""

    try:
        document = fitz.open(file_path)

        for page in document:
            text += page.get_text()

        document.close()

    except Exception:
        return ""

    return text


def extract_docx_text(file_path):

    text = ""

    try:
        document = Document(file_path)

        for paragraph in document.paragraphs:
            text += paragraph.text + "\n"

        for table in document.tables:

            for row in table.rows:

                for cell in row.cells:
                    text += cell.text + " "

                text += "\n"

    except Exception:
        return ""

    return text


def extract_resume_text(file_path, filename):

    extension = filename.rsplit(".", 1)[-1].lower()

    if extension == "pdf":
        return extract_pdf_text(file_path)

    if extension == "docx":
        return extract_docx_text(file_path)

    return ""


def clean_text(text):

    text = text.lower()

    text = re.sub(r"\s+", " ", text)

    return text.strip()


# ============================================================
# SECTION DETECTION
# ============================================================

def detect_sections(text):

    lower_text = clean_text(text)

    sections = {

        "summary": [
            "summary",
            "profile",
            "objective",
            "professional summary"
        ],

        "skills": [
            "skills",
            "technical skills",
            "core skills",
            "skills & technologies"
        ],

        "experience": [
            "experience",
            "work experience",
            "professional experience"
        ],

        "education": [
            "education",
            "academic background",
            "qualification"
        ],

        "projects": [
            "projects",
            "academic projects",
            "personal projects"
        ],

        "certifications": [
            "certifications",
            "certificates"
        ]
    }

    found_sections = []

    for section_name, keywords in sections.items():

        for keyword in keywords:

            if keyword in lower_text:
                found_sections.append(section_name)
                break

    return list(dict.fromkeys(found_sections))


# ============================================================
# CONTACT INFORMATION
# ============================================================

def detect_contact_information(text):

    email = re.search(
        r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}",
        text
    )

    phone = re.search(
        r"(?:\+91[\s-]?)?[6-9]\d{9}",
        text
    )

    linkedin = "linkedin.com" in text.lower()

    github = "github.com" in text.lower()

    return {
        "email": bool(email),
        "phone": bool(phone),
        "linkedin": linkedin,
        "github": github
    }


# ============================================================
# SKILL MATCHING
# ============================================================

def find_matching_skills(text, required_skills):

    lower_text = clean_text(text)

    matched = []
    missing = []

    for skill in required_skills:

        skill_key = skill.lower()

        aliases = SKILL_ALIASES.get(
            skill_key,
            [skill_key]
        )

        found = False

        for alias in aliases:

            pattern = r"(?<![a-z0-9])" + re.escape(alias) + r"(?![a-z0-9])"

            if re.search(pattern, lower_text):
                found = True
                break

        if found:
            matched.append(skill)

        else:
            missing.append(skill)

    return matched, missing


# ============================================================
# KEYWORD ANALYSIS
# ============================================================

def calculate_keyword_score(matched, total):

    if total == 0:
        return 0

    return round((len(matched) / total) * 100)


# ============================================================
# ATS SCORE
# ============================================================

def calculate_ats_score(
    skill_score,
    keyword_score,
    section_score,
    contact_score
):

    score = (
        skill_score * 0.50 +
        keyword_score * 0.20 +
        section_score * 0.20 +
        contact_score * 0.10
    )

    return round(score)


# ============================================================
# SUGGESTIONS
# ============================================================

def generate_suggestions(
    missing_skills,
    sections,
    contact
):

    suggestions = []

    if missing_skills:

        suggestions.append(
            "Add relevant skills such as: "
            + ", ".join(missing_skills[:5])
        )

    if "experience" not in sections:

        suggestions.append(
            "Add a clear Work Experience section."
        )

    if "projects" not in sections:

        suggestions.append(
            "Add relevant projects with technologies used and your contribution."
        )

    if "education" not in sections:

        suggestions.append(
            "Add your Education section."
        )

    if not contact["email"]:

        suggestions.append(
            "Add a professional email address."
        )

    if not contact["phone"]:

        suggestions.append(
            "Add your phone number."
        )

    if not contact["linkedin"]:

        suggestions.append(
            "Add your LinkedIn profile."
        )

    if not suggestions:

        suggestions.append(
            "Your resume matches the selected role well. "
            "Keep improving your achievements and measurable results."
        )

    return suggestions


# ============================================================
# SCORE MESSAGE
# ============================================================

def get_score_message(score):

    if score >= 85:

        return "Excellent ATS compatibility!"

    elif score >= 70:

        return "Good ATS compatibility with some improvements needed."

    elif score >= 50:

        return "Average ATS compatibility. Several improvements are recommended."

    else:

        return "Low ATS compatibility. Improve your resume before applying."


# ============================================================
# HOME ROUTE
# ============================================================

# ============================================================
# HOME ROUTE
# ============================================================

@app.route("/", methods=["GET"])
def home():
    return send_from_directory(BASE_DIR, "Saksenaji.html")


# ============================================================
# CSS ROUTE
# ============================================================

@app.route("/Saksenaji.css")
def css_file():
    return send_from_directory(BASE_DIR, "Saksenaji.css")


# ============================================================
# JAVASCRIPT ROUTE
# ============================================================

@app.route("/Saksenaji.js")
def js_file():
    return send_from_directory(BASE_DIR, "Saksenaji.js")


# ============================================================
# IMAGE ROUTE
# ============================================================

@app.route("/Images/<path:filename>")
def image_files(filename):
    return send_from_directory(
        os.path.join(BASE_DIR, "Images"),
        filename
    )


# ============================================================
# GET AVAILABLE JOB ROLES
# ============================================================

@app.route("/api/roles", methods=["GET"])
def get_roles():

    roles = []

    for role_id, profile in ROLE_PROFILES.items():

        roles.append({
            "id": role_id,
            "name": profile["name"],
            "skills": profile["skills"]
        })

    return jsonify({
        "success": True,
        "roles": roles
    })


# ============================================================
# RESUME ANALYSIS API
# ============================================================

@app.route("/api/analyze", methods=["POST"])
def analyze_resume():

    # --------------------------------------------------------
    # Check resume
    # --------------------------------------------------------

    if "resume" not in request.files:

        return jsonify({
            "success": False,
            "message": "Please upload a resume."
        }), 400

    resume = request.files["resume"]

    if not resume.filename:

        return jsonify({
            "success": False,
            "message": "No resume file selected."
        }), 400


    # --------------------------------------------------------
    # Check file type
    # --------------------------------------------------------

    if not allowed_file(resume.filename):

        return jsonify({
            "success": False,
            "message": "Only PDF and DOCX files are supported."
        }), 400


    # --------------------------------------------------------
    # Get job role
    # --------------------------------------------------------

    job_role = request.form.get(
        "job_role",
        "frontend-developer"
    ).strip().lower()


    if job_role not in ROLE_PROFILES:

        return jsonify({
            "success": False,
            "message": "Invalid job role selected."
        }), 400


    # --------------------------------------------------------
    # Check file size
    # --------------------------------------------------------

    resume.seek(0, os.SEEK_END)

    file_size = resume.tell()

    resume.seek(0)

    if file_size > MAX_FILE_SIZE:

        return jsonify({
            "success": False,
            "message": "File size must be 5 MB or less."
        }), 400


    # --------------------------------------------------------
    # Save temporary file
    # --------------------------------------------------------

    extension = resume.filename.rsplit(".", 1)[-1].lower()

    temp_file = tempfile.NamedTemporaryFile(
        delete=False,
        suffix="." + extension
    )

    temp_path = temp_file.name

    temp_file.close()


    try:

        resume.save(temp_path)


        # ----------------------------------------------------
        # Extract text
        # ----------------------------------------------------

        resume_text = extract_resume_text(
            temp_path,
            resume.filename
        )


        if not resume_text.strip():

            return jsonify({
                "success": False,
                "message": "Could not extract text from the resume."
            }), 400


        # ----------------------------------------------------
        # Get selected role
        # ----------------------------------------------------

        profile = ROLE_PROFILES[job_role]

        required_skills = profile["skills"]


        # ----------------------------------------------------
        # Find skills
        # ----------------------------------------------------

        matched_skills, missing_skills = find_matching_skills(
            resume_text,
            required_skills
        )


        # ----------------------------------------------------
        # Sections
        # ----------------------------------------------------

        sections = detect_sections(resume_text)

        contact = detect_contact_information(resume_text)


        # ----------------------------------------------------
        # Calculate scores
        # ----------------------------------------------------

        total_skills = len(required_skills)

        matched_count = len(matched_skills)

        skill_score = calculate_keyword_score(
            matched_skills,
            total_skills
        )


        keyword_score = skill_score


        section_score = round(
            (len(sections) / 6) * 100
        )

        section_score = min(section_score, 100)


        contact_items = sum(
            1 for value in contact.values()
            if value
        )

        contact_score = round(
            (contact_items / 4) * 100
        )


        ats_score = calculate_ats_score(
            skill_score,
            keyword_score,
            section_score,
            contact_score
        )


        # ----------------------------------------------------
        # Suggestions
        # ----------------------------------------------------

        suggestions = generate_suggestions(
            missing_skills,
            sections,
            contact
        )


        # ----------------------------------------------------
        # Final response
        # ----------------------------------------------------

        result = {

            "success": True,

            "fileName": resume.filename,

            "jobRole": job_role,

            "jobRoleName": profile["name"],

            "score": ats_score,

            "scoreMessage": get_score_message(
                ats_score
            ),

            "matched": matched_count,

            "total": total_skills,

            "skillCount": matched_count,

            "keywordCount": matched_count,

            "missingCount": len(missing_skills),

            "skills": matched_skills,

            "missing": missing_skills,

            "suggestions": suggestions,

            "sections": sections,

            "contact": contact,

            "analysis": {

                "skillScore": skill_score,

                "keywordScore": keyword_score,

                "sectionScore": section_score,

                "contactScore": contact_score

            }
        }




#        # ----------------------------------------------------
        # SAVE ANALYSIS RESULT IN MYSQL DATABASE
        # ----------------------------------------------------

        try:
            connection = get_db_connection()
            cursor = connection.cursor()

            sql = """
                INSERT INTO resume_history
                (user_id, resume_name, ats_score, matched_skills, missing_skills)
                VALUES (%s, %s, %s, %s, %s)
            """

            values = (
                None,
                resume.filename,
                ats_score,
                json.dumps(matched_skills),
                json.dumps(missing_skills)
            )

            cursor.execute(sql, values)
            connection.commit()

            cursor.close()
            connection.close()

            result["databaseSaved"] = True

        except Exception as db_error:
            print("Database Save Error:", db_error)
            result["databaseSaved"] = False

        # SEND FINAL RESULT
        return jsonify(result)

    except Exception as error:

        return jsonify({
            "success": False,
            "message": "Something went wrong while analyzing the resume.",
            "error": str(error)
        }), 500

    finally:

        if os.path.exists(temp_path):
            os.remove(temp_path)


# ============================================================
# RUN FLASK SERVER
# ============================================================


# ============================================================
# HISTORY API - LOAD, DELETE ONE, DELETE ALL
# ============================================================

@app.route("/api/history", methods=["GET"])
def get_history():

    connection = None
    cursor = None

    try:
        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        cursor.execute("""
            SELECT id, resume_name, ats_score,
                   matched_skills, missing_skills
            FROM resume_history
            ORDER BY id DESC
        """)

        rows = cursor.fetchall()

        history = []

        for row in rows:
            history.append({
                "id": row["id"],
                "resumeName": row["resume_name"],
                "score": row["ats_score"],
                "matchedSkills": json.loads(row["matched_skills"] or "[]"),
                "missingSkills": json.loads(row["missing_skills"] or "[]")
            })

        return jsonify({
            "success": True,
            "history": history
        })

    except Exception as error:
        print("Load History Error:", error)
        return jsonify({"success": False, "message": str(error)}), 500

    finally:
        if cursor:
            cursor.close()
        if connection:
            connection.close()


@app.route("/api/history/<int:record_id>", methods=["DELETE"])
def delete_history(record_id):

    connection = None
    cursor = None

    try:
        connection = get_db_connection()
        cursor = connection.cursor()

        cursor.execute(
            "DELETE FROM resume_history WHERE id = %s",
            (record_id,)
        )

        if cursor.rowcount == 0:
            return jsonify({
                "success": False,
                "message": "History record not found."
            }), 404

        connection.commit()

        return jsonify({
            "success": True,
            "message": "History deleted successfully."
        })

    except Exception as error:
        if connection:
            connection.rollback()

        return jsonify({"success": False, "message": str(error)}), 500

    finally:
        if cursor:
            cursor.close()
        if connection:
            connection.close()


@app.route("/api/history", methods=["DELETE"])
def delete_all_history():

    connection = None
    cursor = None

    try:
        connection = get_db_connection()
        cursor = connection.cursor()

        cursor.execute("DELETE FROM resume_history")
        connection.commit()

        return jsonify({
            "success": True,
            "message": "All history deleted successfully."
        })

    except Exception as error:
        if connection:
            connection.rollback()

        return jsonify({"success": False, "message": str(error)}), 500

    finally:
        if cursor:
            cursor.close()
        if connection:
            connection.close()


# ============================================================
# SAVED REPORTS API - DELETE ONE, DELETE ALL
# ============================================================

@app.route("/api/saved-reports/<int:report_id>", methods=["DELETE"])
def delete_saved_report(report_id):

    connection = None
    cursor = None

    try:
        connection = get_db_connection()
        cursor = connection.cursor()

        cursor.execute(
            "DELETE FROM saved_reports WHERE id = %s",
            (report_id,)
        )

        if cursor.rowcount == 0:
            return jsonify({
                "success": False,
                "message": "Saved report not found."
            }), 404

        connection.commit()

        return jsonify({
            "success": True,
            "message": "Saved report deleted successfully."
        })

    except Exception as error:
        if connection:
            connection.rollback()

        return jsonify({"success": False, "message": str(error)}), 500

    finally:
        if cursor:
            cursor.close()
        if connection:
            connection.close()


@app.route("/api/saved-reports", methods=["DELETE"])
def delete_all_saved_reports():

    connection = None
    cursor = None

    try:
        connection = get_db_connection()
        cursor = connection.cursor()

        cursor.execute("DELETE FROM saved_reports")
        connection.commit()

        return jsonify({
            "success": True,
            "message": "All saved reports deleted successfully."
        })

    except Exception as error:
        if connection:
            connection.rollback()

        return jsonify({"success": False, "message": str(error)}), 500

    finally:
        if cursor:
            cursor.close()
        if connection:
            connection.close()


# ============================================================
# SAVED REPORTS API
# ============================================================

@app.route("/api/saved-reports", methods=["POST"])
def save_report():

    connection = None
    cursor = None

    try:
        data = request.get_json(silent=True) or {}
        report = data.get("reportData")

        if not isinstance(report, dict) or not report:
            return jsonify({
                "success": False,
                "message": "No report data received."
            }), 400

        resume_name = report.get("fileName") or "Resume Report"
        ats_score = report.get("score", 0)

        connection = get_db_connection()
        cursor = connection.cursor()

        sql = """
            INSERT INTO saved_reports
            (user_id, resume_name, ats_score, report_data)
            VALUES (%s, %s, %s, %s)
        """

        cursor.execute(sql, (
            None,
            resume_name,
            ats_score,
            json.dumps(report)
        ))

        connection.commit()

        return jsonify({
            "success": True,
            "message": "Report saved successfully.",
            "id": cursor.lastrowid
        }), 201

    except Exception as error:
        print("Save Report Error:", error)

        return jsonify({
            "success": False,
            "message": "Could not save report.",
            "error": str(error)
        }), 500

    finally:
        if cursor:
            cursor.close()
        if connection:
            connection.close()


# ============================================================
# LOAD SAVED REPORTS API
# ============================================================

@app.route("/api/saved-reports", methods=["GET"])
def get_saved_reports():

    connection = None
    cursor = None

    try:
        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        cursor.execute("""
            SELECT id, resume_name, ats_score,
                   report_data, created_at
            FROM saved_reports
            ORDER BY id DESC
        """)

        rows = cursor.fetchall()

        reports = []

        for row in rows:
            reports.append({
                "id": row["id"],
                "resumeName": row["resume_name"],
                "score": row["ats_score"],
                "reportData": json.loads(row["report_data"]),
                "createdAt": str(row["created_at"])
            })

        return jsonify({
            "success": True,
            "reports": reports
        }), 200

    except Exception as error:
        print("Load Saved Reports Error:", error)

        return jsonify({
            "success": False,
            "message": str(error)
        }), 500

    finally:
        if cursor:
            cursor.close()
        if connection:
            connection.close()


if __name__ == "__main__":

    app.run(
        debug=True,
        host="127.0.0.1",
        port=5000
    )