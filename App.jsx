
import { useState, useEffect } from "react";
import axios from "axios";
import "./App.css";

const API_URL = "http://127.0.0.1:8000";

export default function App() {
  const [leads, setLeads] = useState([]);
  const [search, setSearch] = useState("");

  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    purpose: "",
  });

  const [editPhone, setEditPhone] = useState(null);
  const [loading, setLoading] = useState(false);
  const [fetchLoading, setFetchLoading] = useState(false);
  const [messageLoading, setMessageLoading] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [draftModal, setDraftModal] = useState({
    open: false,
    name: "",
    text: "",
  });

  // 1. Fetch Leads
  const fetchLeads = async () => {
    try {
      setFetchLoading(true);
      setError("");

      const response = await axios.get(`${API_URL}/leads`);

      const data = Array.isArray(response.data)
        ? response.data
        : response.data.leads || [];

      setLeads(data);
    } catch (err) {
      console.error(err);
      setError("Unable to load leads. Check your backend.");
    } finally {
      setFetchLoading(false);
    }
  };

  useEffect(() => {
    fetchLeads();
  }, []);

  // 2. Input Change
  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // 3. Add or Update Lead
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (
      !formData.name.trim() ||
      !formData.phone.trim() ||
      !formData.purpose.trim()
    ) {
      setError("Please fill all fields.");
      return;
    }

    if (!/^\d{10,15}$/.test(formData.phone.trim())) {
      setError("Enter a valid phone number (10-15 digits).");
      return;
    }

    try {
      setLoading(true);
      setError("");
      setSuccess("");

      const payload = {
        name: formData.name.trim(),
        phone: formData.phone.trim(),
        purpose: formData.purpose.trim(),
      };

      if (editPhone) {
        await axios.put(
          `${API_URL}/leads/${encodeURIComponent(editPhone)}`,
          payload
        );

        setSuccess("Lead updated successfully!");
      } else {
        await axios.post(`${API_URL}/leads`, payload);

        setSuccess("Lead added successfully!");
      }

      setFormData({
        name: "",
        phone: "",
        purpose: "",
      });

      setEditPhone(null);

      await fetchLeads();
    } catch (err) {
      console.error(err);

      setError(
        err.response?.data?.detail ||
        "Unable to save lead."
      );
    } finally {
      setLoading(false);
    }
  };

  // 4. Edit Lead
  const handleEdit = (lead) => {
    setFormData({
      name: lead.name || "",
      phone: lead.phone || "",
      purpose: lead.purpose || "",
    });

    setEditPhone(lead.phone);

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  // 5. Cancel Edit
  const cancelEdit = () => {
    setEditPhone(null);

    setFormData({
      name: "",
      phone: "",
      purpose: "",
    });
  };

  // 6. Delete Lead
  const handleDelete = async (phone) => {
    const confirmDelete = window.confirm(
      "Are you sure you want to delete this lead?"
    );

    if (!confirmDelete) return;

    try {
      setError("");
      setSuccess("");

      await axios.delete(
        `${API_URL}/leads/${encodeURIComponent(phone)}`
      );

      setSuccess("Lead deleted successfully!");

      await fetchLeads();
    } catch (err) {
      console.error(err);

      setError(
        err.response?.data?.detail ||
        "Unable to delete lead."
      );
    }
  };

  // 7. Generate AI Follow-up Message
  const handleFollowup = async (lead) => {
    if (!lead.id) {
      setError(
        "Lead ID is missing. Check your MySQL table."
      );
      return;
    }

    try {
      setMessageLoading(lead.id);
      setError("");

      const response = await axios.get(
        `${API_URL}/leads/${lead.id}/draft-message`
      );

      const draft = response.data.draft_message;

      if (!draft) {
        throw new Error("AI did not generate a message.");
      }

      setDraftModal({
        open: true,
        name: lead.name,
        text: draft.trim(),
      });
    } catch (err) {
      console.error(err);

      setError(
        err.response?.data?.detail ||
        err.message ||
        "Unable to generate AI message."
      );
    } finally {
      setMessageLoading(null);
    }
  };

  // 8. Copy Message
  const copyMessage = async () => {
    try {
      await navigator.clipboard.writeText(
        draftModal.text
      );

      setSuccess("Message copied successfully!");
    } catch (err) {
      console.error(err);
      setError("Unable to copy message.");
    }
  };

  // 9. Close Modal
  const closeModal = () => {
    setDraftModal({
      open: false,
      name: "",
      text: "",
    });
  };

  // 10. Search Leads
  const filteredLeads = leads.filter((lead) => {
    const value = search.toLowerCase();

    return (
      lead.name?.toLowerCase().includes(value) ||
      lead.phone?.toLowerCase().includes(value) ||
      lead.purpose?.toLowerCase().includes(value)
    );
  });

  // 11. Dashboard Counts
  const totalLeads = leads.length;

  return (
    <div className="app-container">

      {/* Header */}
      <header className="header">
        <div>
          <span className="header-tag">CRM MANAGEMENT</span>
          <h1>Lead Generation CRM</h1>
          <p>
            Manage customer enquiries and create
            personalized AI follow-up messages.
          </p>
        </div>

        <button
          className="refresh-btn"
          onClick={fetchLeads}
          disabled={fetchLoading}
        >
          ↻ {fetchLoading ? "Loading..." : "Refresh"}
        </button>
      </header>

      {/* Notifications */}
      {error && (
        <div className="alert error-alert">
          {error}
          <button onClick={() => setError("")}>×</button>
        </div>
      )}

      {success && (
        <div className="alert success-alert">
          {success}
          <button onClick={() => setSuccess("")}>×</button>
        </div>
      )}

      {/* Dashboard */}
      <section className="dashboard-cards">

        <div className="stat-card">
          <div className="stat-icon blue">♙</div>
          <div>
            <p>Total Leads</p>
            <h2>{totalLeads}</h2>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon green">✚</div>
          <div>
            <p>Today's Leads</p>
            <h2>
              {leads.filter((lead) => {
                if (!lead.created_at) return false;

                const date = new Date(lead.created_at);
                const today = new Date();

                return (
                  date.getDate() === today.getDate() &&
                  date.getMonth() === today.getMonth() &&
                  date.getFullYear() === today.getFullYear()
                );
              }).length}
            </h2>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon purple">✉</div>
          <div>
            <p>AI Follow-up</p>
            <h2>Ready</h2>
          </div>
        </div>

      </section>

      {/* Add Lead Form */}
      <section className="form-section">

        <div className="section-heading">
          <div>
            <h2>
              {editPhone ? "Update Lead" : "Add New Lead"}
            </h2>
            <p>Enter customer information below.</p>
          </div>

          <span className="form-badge">
            {editPhone ? "EDIT MODE" : "NEW LEAD"}
          </span>
        </div>

        <form onSubmit={handleSubmit} className="lead-form">

          <div className="form-group">
            <label>Customer Name</label>

            <input
              type="text"
              name="name"
              placeholder="Enter customer name"
              value={formData.name}
              onChange={handleChange}
              maxLength={100}
              required
            />
          </div>

          <div className="form-group">
            <label>Phone Number</label>

            <input
              type="tel"
              name="phone"
              placeholder="Enter phone number"
              value={formData.phone}
              onChange={handleChange}
              maxLength={15}
              required
            />
          </div>

          <div className="form-group full-width">
            <label>Customer Purpose</label>

            <textarea
              name="purpose"
              placeholder="What service is the customer interested in?"
              value={formData.purpose}
              onChange={handleChange}
              rows="3"
              required
            />
          </div>

          <div className="form-actions">
            <button
              type="submit"
              className="save-btn"
              disabled={loading}
            >
              {loading
                ? "Please wait..."
                : editPhone
                ? "Update Lead"
                : "+ Save Lead"}
            </button>

            {editPhone && (
              <button
                type="button"
                className="cancel-btn"
                onClick={cancelEdit}
              >
                Cancel
              </button>
            )}
          </div>

        </form>
      </section>

      {/* Lead Pipeline */}
      <section className="pipeline-section">

        <div className="section-heading">
          <div>
            <h2>Lead Pipeline</h2>
            <p>All customer leads stored in MySQL.</p>
          </div>

          <span className="lead-count">
            {filteredLeads.length} Leads
          </span>
        </div>

        {/* Search */}
        <div className="search-section">

          <div className="search-box">
            <span>⌕</span>

            <input
              type="text"
              placeholder="Search name, phone or purpose..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <button
            className="clear-search-btn"
            onClick={() => setSearch("")}
          >
            Clear Search
          </button>

        </div>

        {/* Table */}
        {fetchLoading ? (
          <div className="empty-message">
            Loading leads...
          </div>
        ) : filteredLeads.length === 0 ? (
          <div className="empty-message">
            No leads found.
          </div>
        ) : (

          <div className="table-container">

            <table className="leads-table">

              <thead>
                <tr>
                  <th>Customer</th>
                  <th>Phone</th>
                  <th>Purpose</th>
                  <th>Created At</th>
                  <th>AI Follow-up</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>

                {filteredLeads.map((lead, index) => (

                  <tr key={lead.id ?? lead.phone ?? index}>

                    <td>
                      <div className="customer-cell">
                        <div className="avatar">
                          {lead.name?.charAt(0).toUpperCase()}
                        </div>

                        <strong>{lead.name}</strong>
                      </div>
                    </td>

                    <td>{lead.phone}</td>

                    <td className="purpose-cell">
                      {lead.purpose}
                    </td>

                    <td>
                      {lead.created_at
                        ? new Date(lead.created_at).toLocaleDateString()
                        : "—"}
                    </td>

                    <td>
                      <button
                        className="draft-btn"
                        onClick={() => handleFollowup(lead)}
                        disabled={messageLoading !== null}
                      >
                        {messageLoading === lead.id
                          ? "Generating..."
                          : "✦ Create Message"}
                      </button>
                    </td>

                    <td>
                      <div className="action-buttons">

                        <button
                          className="edit-btn"
                          onClick={() => handleEdit(lead)}
                          title="Edit lead"
                        >
                          Edit
                        </button>

                        <button
                          className="delete-btn"
                          onClick={() => handleDelete(lead.phone)}
                          title="Delete lead"
                        >
                          Delete
                        </button>

                      </div>
                    </td>

                  </tr>

                ))}

              </tbody>

            </table>

          </div>

        )}

      </section>

      {/* AI Message Modal */}
      {draftModal.open && (

        <div className="modal-overlay" onClick={closeModal}>

          <div
            className="modal-content"
            onClick={(e) => e.stopPropagation()}
          >

            <div className="modal-header">

              <div>
                <span className="ai-tag">AI GENERATED</span>
                <h2>Follow-up Message</h2>
                <p>Customer: {draftModal.name}</p>
              </div>

              <button
                className="close-btn"
                onClick={closeModal}
              >
                ×
              </button>

            </div>

            <label className="message-label">
              WhatsApp Message
            </label>

            <textarea
              className="draft-textarea"
              value={draftModal.text}
              readOnly
              rows="8"
            />

            <div className="modal-actions">

              <button
                className="copy-btn"
                onClick={copyMessage}
              >
                ▣ Copy Message
              </button>

              <button
                className="cancel-btn"
                onClick={closeModal}
              >
                Close
              </button>

            </div>

          </div>

        </div>

      )}

    </div>
  );
}
