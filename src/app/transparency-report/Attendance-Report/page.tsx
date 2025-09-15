"use client";
// components/TransparencyReport.tsx
import Navbar from "../../Components/Navbar";

import Link from "next/link";
import { useState, useEffect } from "react";
import { db, storage } from "@/app/Firebase/firebase";
import { collection, getDocs, query, where } from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";

// PDF libraries
import jsPDF from "jspdf";

interface AttendanceRecord {
  action: string;
  barangay: string;
  checkInTime: string;
  docId: string;
  email: string;
  eventId: string;
  name: string;
  phone: string;
  status: string;
  submittedAt: any;
  userId: string;
}

const TransparencyReport = () => {
  const [selectedEvent, setSelectedEvent] = useState("");
  const [events, setEvents] = useState<string[]>([]);
  const [attendees, setAttendees] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingAttendees, setLoadingAttendees] = useState(false);

  // 🔹 Fetch unique event IDs
  useEffect(() => {
    const fetchEvents = async () => {
      try {
        const querySnapshot = await getDocs(collection(db, "eventAttendance"));
        const eventIds: string[] = [];
        querySnapshot.forEach((doc) => {
          const data = doc.data() as AttendanceRecord;
          if (data.eventId && !eventIds.includes(data.eventId)) {
            eventIds.push(data.eventId);
          }
        });
        setEvents(eventIds);
      } catch (error) {
        console.error("Error fetching events:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchEvents();
  }, []);

  // 🔹 Fetch attendees when event is selected
  useEffect(() => {
    if (!selectedEvent) {
      setAttendees([]);
      return;
    }

    const fetchAttendees = async () => {
      setLoadingAttendees(true);
      try {
        const q = query(
          collection(db, "eventAttendance"),
          where("eventId", "==", selectedEvent)
        );
        const querySnapshot = await getDocs(q);
        const records: AttendanceRecord[] = [];
        querySnapshot.forEach((doc) => {
          records.push(doc.data() as AttendanceRecord);
        });
        setAttendees(records);
      } catch (error) {
        console.error("Error fetching attendees:", error);
      } finally {
        setLoadingAttendees(false);
      }
    };

    fetchAttendees();
  }, [selectedEvent]);

  // 🔹 Upload file to Firebase Storage
  const uploadReport = async (file: File, eventId: string) => {
    try {
      const storageRef = ref(storage, `reports/${eventId}/${file.name}`);
      const snapshot = await uploadBytes(storageRef, file);
      const downloadURL = await getDownloadURL(snapshot.ref);
      console.log("File uploaded. Download URL:", downloadURL);
      return downloadURL;
    } catch (error) {
      console.error("Upload failed:", error);
      throw error;
    }
  };

  const handleGenerate = () => {
    if (!selectedEvent) return alert("Please select an event first.");
    console.log(`Generating report for: ${selectedEvent}`);
  };

  // 🔹 Generate + Download + Upload to Firestorage
  const handleDownload = async () => {
    if (!selectedEvent) return alert("Please select an event first.");
    if (attendees.length === 0)
      return alert("No attendees available to download.");

    const doc = new jsPDF();

    // Title
    doc.setFontSize(16);
    doc.text("Attendance Report", 14, 20);
    doc.setFontSize(12);
    doc.text(`Event ID: ${selectedEvent}`, 14, 28);
    doc.text(`Generated: ${new Date().toLocaleString()}`, 14, 36);

    // Table
    autoTable(doc, {
      startY: 45,
      head: [["Name", "Email", "Phone", "Barangay", "Status", "Check-In Time"]],
      body: attendees.map((a) => [
        a.name,
        a.email,
        a.phone,
        a.barangay,
        a.status,
        new Date(a.checkInTime).toLocaleString(),
      ]),
      styles: { fontSize: 10 },
      headStyles: { fillColor: [17, 103, 177] }, // blue header
    });

    // Convert PDF to Blob
    const pdfBlob = doc.output("blob");
    const file = new File([pdfBlob], `attendance_report_${selectedEvent}.pdf`, {
      type: "application/pdf",
    });

    try {
      const url = await uploadReport(file, selectedEvent);
      alert(`Report uploaded! Access it here: ${url}`);
    } catch (err) {
      alert("Failed to upload report.");
    }

    // Still allow local download
    doc.save(`attendance_report_${selectedEvent}.pdf`);
  };

  return (
    <div className="ml-[260px] min-h-screen p-6 bg-[#e7f0fa] overflow-auto">
      {/* Page Header */}
      <div className="mb-6">
        <h1 className="text-3xl font-semibold text-gray-800">
          Transparency Report
        </h1>
        <p className="text-lg text-gray-600 mt-1">
          Create reports and activities for internal tracking.
        </p>
      </div>

      {/* Report Section */}
      <div className="w-full bg-white rounded-xl shadow-md">
        {/* Blue Header */}
        <div className="relative bg-[#1167B1] text-white px-6 py-4 rounded-t-xl">
          <Link href="/transparency-report">
            <button className="absolute left-6 top-1/2 -translate-y-1/2 text-xl hover:opacity-80">
              ←
            </button>
          </Link>
          <h2 className="text-center text-3xl font-semibold">
            Attendance Report
          </h2>
        </div>

        {/* Main Content */}
        <div className="p-6 flex flex-col lg:flex-row gap-6">
          {/* Template Preview (Left) */}
          <div className="lg:w-2/3 w-full border border-gray-300 rounded-md p-4 flex items-center justify-center bg-gray-50">
            <img
              src="/report-template.png"
              alt="Attendance Report Template"
              className="max-w-full h-auto"
            />
          </div>

          {/* Selector & Buttons (Right) */}
          <div className="lg:w-1/3 w-full flex flex-col gap-4">
            {loading ? (
              <p className="text-gray-600">Loading events...</p>
            ) : (
              <select
                className="border border-gray-300 rounded-md p-2"
                value={selectedEvent}
                onChange={(e) => setSelectedEvent(e.target.value)}
              >
                <option value="">-- Select Event --</option>
                {events.map((eventId, idx) => (
                  <option key={idx} value={eventId}>
                    {eventId}
                  </option>
                ))}
              </select>
            )}

            <button
              className="bg-[#FCD116] text-white px-4 py-2 rounded-md hover:bg-yellow-400"
              onClick={handleGenerate}
            >
              Generate
            </button>
            <button
              className="bg-[#1167B1] text-white px-4 py-2 rounded-md hover:bg-blue-800"
              onClick={handleDownload}
            >
              Download & Upload PDF
            </button>
          </div>
        </div>

        {/* Attendees Table */}
        <div className="p-6">
          <h3 className="text-xl font-semibold mb-4 text-gray-800">
            Attendees
          </h3>
          {loadingAttendees ? (
            <p className="text-gray-600">Loading attendees...</p>
          ) : attendees.length === 0 ? (
            <p className="text-gray-600">No attendees found for this event.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border border-gray-300 rounded-md text-sm">
                <thead className="bg-gray-100">
                  <tr>
                    <th className="px-4 py-2 border">Name</th>
                    <th className="px-4 py-2 border">Email</th>
                    <th className="px-4 py-2 border">Phone</th>
                    <th className="px-4 py-2 border">Barangay</th>
                    <th className="px-4 py-2 border">Status</th>
                    <th className="px-4 py-2 border">Check-In Time</th>
                  </tr>
                </thead>
                <tbody>
                  {attendees.map((a, idx) => (
                    <tr key={idx} className="hover:bg-gray-50">
                      <td className="px-4 py-2 border">{a.name}</td>
                      <td className="px-4 py-2 border">{a.email}</td>
                      <td className="px-4 py-2 border">{a.phone}</td>
                      <td className="px-4 py-2 border">{a.barangay}</td>
                      <td className="px-4 py-2 border">{a.status}</td>
                      <td className="px-4 py-2 border">
                        {new Date(a.checkInTime).toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <Navbar />
    </div>
  );
};

export default TransparencyReport;
