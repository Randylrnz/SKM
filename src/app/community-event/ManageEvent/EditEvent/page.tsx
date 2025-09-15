'use client';

import { useState, useEffect } from "react";
import { db, storage } from "@/app/Firebase/firebase"; // Adjust path to your firebase config
import { collection, getDocs, doc, getDoc, updateDoc } from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import Navbar from "../../../Components/Navbar";

interface EventData {
  id: string;
  title: string;
  description: string;
  date: string;
  time: string; // Added time property
  deadline: string;
  location: string;
  capacity: number | string;
  image: string;
  approval: string;
  createdAt: string;
}

export default function EditEventPage() {
  const [events, setEvents] = useState<EventData[]>([]);
  const [selectedEventId, setSelectedEventId] = useState<string>("");
  const [eventData, setEventData] = useState<Partial<EventData>>({});
  const [newImageFile, setNewImageFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [errors, setErrors] = useState<{ [key: string]: string }>({});

  // Fetch all events on mount
  useEffect(() => {
    const fetchEvents = async () => {
      setLoading(true);
      try {
        const colRef = collection(db, "events");
        const snapshot = await getDocs(colRef);
        const eventsList: EventData[] = [];
        snapshot.forEach(docSnap => {
          const data = docSnap.data();
          eventsList.push({
            id: docSnap.id,
            title: data.title || "",
            description: data.description || "",
            date: data.date || "",
            time: data.time || "", // Fetch time
            deadline: data.deadline || "",
            location: data.location || "",
            capacity: data.capacity || "",
            image: data.image || "",
            approval: data.approval || "",
            createdAt: data.createdAt || "",
          });
        });
        setEvents(eventsList);
      } catch (error) {
        console.error("Failed to fetch events:", error);
        alert("Failed to fetch events.");
      } finally {
        setLoading(false);
      }
    };

    fetchEvents();
  }, []);

  // Fetch selected event details
  useEffect(() => {
    if (!selectedEventId) {
      setEventData({});
      setNewImageFile(null);
      setErrors({});
      return;
    }

    const fetchEvent = async () => {
      setLoading(true);
      try {
        const docRef = doc(db, "events", selectedEventId);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          setEventData(docSnap.data() as EventData);
          setNewImageFile(null);
          setErrors({});
        } else {
          alert("Selected event not found.");
          setEventData({});
          setNewImageFile(null);
          setErrors({});
        }
      } catch (error) {
        console.error("Error fetching event:", error);
        alert("Failed to fetch event data.");
        setEventData({});
        setNewImageFile(null);
        setErrors({});
      } finally {
        setLoading(false);
      }
    };

    fetchEvent();
  }, [selectedEventId]);

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setEventData(prev => ({
      ...prev,
      [name]: value,
    }));

    setErrors(prev => ({
      ...prev,
      [name]: "",
    }));
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setNewImageFile(e.target.files[0]);
    }
  };

  const validateForm = () => {
    const newErrors: { [key: string]: string } = {};
    if (!eventData.title || eventData.title.trim() === "") newErrors.title = "Title is required";
    if (!eventData.description || eventData.description.trim() === "")
      newErrors.description = "Description is required";
    if (!eventData.date) newErrors.date = "Event date is required";
    if (!eventData.time) newErrors.time = "Event time is required"; // Validate time
    if (!eventData.deadline) newErrors.deadline = "Registration deadline is required";
    if (!eventData.location || eventData.location.trim() === "")
      newErrors.location = "Location is required";
    if (
      eventData.capacity === undefined ||
      eventData.capacity === null ||
      Number(eventData.capacity) <= 0 ||
      isNaN(Number(eventData.capacity))
    )
      newErrors.capacity = "Capacity must be a positive number";
    if (!eventData.approval) newErrors.approval = "Approval status is required";

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSave = () => {
    if (!validateForm()) return;
    setShowConfirmModal(true);
  };

  const confirmSave = async () => {
    if (!selectedEventId) {
      alert("Please select an event first.");
      setShowConfirmModal(false);
      return;
    }

    setSaving(true);
    setShowConfirmModal(false);

    try {
      let updatedImageUrl = eventData.image || "";

      if (newImageFile) {
        const fileName = `${newImageFile.name}-${Date.now()}`;
        const storageRef = ref(storage, `event-images/${fileName}`);
        await uploadBytes(storageRef, newImageFile);
        updatedImageUrl = await getDownloadURL(storageRef);
      }

      const updatedData: Partial<EventData> = {
        title: eventData.title,
        description: eventData.description,
        date: eventData.date,
        time: eventData.time, // Include time in updatedData
        deadline: eventData.deadline,
        location: eventData.location,
        capacity: Number(eventData.capacity),
        image: updatedImageUrl,
        approval: eventData.approval,
      };

      const docRef = doc(db, "events", selectedEventId);
      await updateDoc(docRef, updatedData);

      alert("Event updated successfully!");

      setEventData(prev => ({
        ...prev,
        ...updatedData,
      }));
      setNewImageFile(null);
      setErrors({});
    } catch (error) {
      console.error("Error updating event:", error);
      alert("Failed to update event.");
    } finally {
      setSaving(false);
    }
  };

  const cancelNewImage = () => setNewImageFile(null);

  return (
    // Main container: Uses padding and centers content, adapts to screen size
    <div className="ml-[260px] min-h-screen p-6 bg-[#e7f0fa] overflow-auto">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-3xl font-semibold text-black mb-6 text-center sm:text-left">
          Edit Community Event
        </h1>

        {loading ? (
          <p className="text-black text-lg text-center">Loading events...⏳</p>
        ) : (
          <>
            {/* Event Selector */}
            <div className="mb-6 bg-white p-4 rounded-xl shadow-md">
              <label htmlFor="eventSelect" className="block mb-2 text-black font-semibold">
                Select Event to Edit
              </label>
              <select
                id="eventSelect"
                value={selectedEventId}
                onChange={(e) => setSelectedEventId(e.target.value)}
                className="w-full p-2 border border-gray-300 rounded-md text-black focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="">-- Select an Event --</option>
                {events.map(ev => (
                  <option key={ev.id} value={ev.id}>
                    {ev.title}
                  </option>
                ))}
              </select>
            </div>

            {/* Form */}
            {selectedEventId && (
              <div className="bg-white p-6 rounded-xl shadow-md">
                {/* Grid layout for form fields on larger screens */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Title */}
                  <div className="mb-4 md:mb-0">
                    <label htmlFor="title" className="block mb-1 font-semibold text-black">
                      Title
                    </label>
                    <input
                      type="text"
                      id="title"
                      name="title"
                      value={eventData.title || ""}
                      onChange={handleInputChange}
                      className={`w-full p-2 border rounded-md text-black ${
                        errors.title ? "border-red-500" : "border-gray-300"
                      }`}
                    />
                    {errors.title && <p className="text-red-600 text-sm mt-1">{errors.title}</p>}
                  </div>

                  {/* Date */}
                  <div className="mb-4 md:mb-0">
                    <label htmlFor="date" className="block mb-1 font-semibold text-black">
                      Event Date
                    </label>
                    <input
                      type="date"
                      id="date"
                      name="date"
                      value={eventData.date || ""}
                      onChange={handleInputChange}
                      className={`w-full p-2 border rounded-md text-black ${
                        errors.date ? "border-red-500" : "border-gray-300"
                      }`}
                    />
                    {errors.date && <p className="text-red-600 text-sm mt-1">{errors.date}</p>}
                  </div>

                  {/* Time - NEW FIELD */}
                  <div className="mb-4 md:mb-0">
                    <label htmlFor="time" className="block mb-1 font-semibold text-black">
                      Event Time
                    </label>
                    <input
                      type="time" // Input type for time
                      id="time"
                      name="time"
                      value={eventData.time || ""}
                      onChange={handleInputChange}
                      className={`w-full p-2 border rounded-md text-black ${
                        errors.time ? "border-red-500" : "border-gray-300"
                      }`}
                    />
                    {errors.time && <p className="text-red-600 text-sm mt-1">{errors.time}</p>}
                  </div>

                  {/* Deadline */}
                  <div className="mb-4 md:mb-0">
                    <label htmlFor="deadline" className="block mb-1 font-semibold text-black">
                      Registration Deadline
                    </label>
                    <input
                      type="date"
                      id="deadline"
                      name="deadline"
                      value={eventData.deadline || ""}
                      onChange={handleInputChange}
                      className={`w-full p-2 border rounded-md text-black ${
                        errors.deadline ? "border-red-500" : "border-gray-300"
                      }`}
                    />
                    {errors.deadline && (
                      <p className="text-red-600 text-sm mt-1">{errors.deadline}</p>
                    )}
                  </div>

                  {/* Location */}
                  <div className="mb-4 md:mb-0">
                    <label htmlFor="location" className="block mb-1 font-semibold text-black">
                      Location
                    </label>
                    <input
                      type="text"
                      id="location"
                      name="location"
                      value={eventData.location || ""}
                      onChange={handleInputChange}
                      className={`w-full p-2 border rounded-md text-black ${
                        errors.location ? "border-red-500" : "border-gray-300"
                      }`}
                    />
                    {errors.location && (
                      <p className="text-red-600 text-sm mt-1">{errors.location}</p>
                    )}
                  </div>

                  {/* Capacity */}
                  <div className="mb-4 md:mb-0">
                    <label htmlFor="capacity" className="block mb-1 font-semibold text-black">
                      Capacity
                    </label>
                    <input
                      type="number"
                      id="capacity"
                      name="capacity"
                      value={eventData.capacity || ""}
                      onChange={handleInputChange}
                      min={1}
                      className={`w-full p-2 border rounded-md text-black ${
                        errors.capacity ? "border-red-500" : "border-gray-300"
                      }`}
                    />
                    {errors.capacity && (
                      <p className="text-red-600 text-sm mt-1">{errors.capacity}</p>
                    )}
                  </div>

                  {/* Approval */}
                  <div className="mb-4 md:mb-0">
                    <label htmlFor="approval" className="block mb-1 font-semibold text-black">
                      Approval Status
                    </label>
                    <select
                      id="approval"
                      name="approval"
                      value={eventData.approval || ""}
                      onChange={handleInputChange}
                      className={`w-full p-2 border rounded-md text-black ${
                        errors.approval ? "border-red-500" : "border-gray-300"
                      }`}
                    >
                      <option value="">-- Select Approval --</option>
                      <option value="Yes">Yes</option>
                      <option value="No">No</option>
                    </select>
                    {errors.approval && (
                      <p className="text-red-600 text-sm mt-1">{errors.approval}</p>
                    )}
                  </div>
                </div>

                {/* Description - spans full width */}
                <div className="mb-4 mt-4">
                  <label htmlFor="description" className="block mb-1 font-semibold text-black">
                    Description
                  </label>
                  <textarea
                    id="description"
                    name="description"
                    rows={4}
                    value={eventData.description || ""}
                    onChange={handleInputChange}
                    className={`w-full p-2 border rounded-md text-black ${
                      errors.description ? "border-red-500" : "border-gray-300"
                    }`}
                  />
                  {errors.description && (
                    <p className="text-red-600 text-sm mt-1">{errors.description}</p>
                  )}
                </div>

                {/* CreatedAt (readonly) */}
                <div className="mb-4">
                  <label htmlFor="createdAt" className="block mb-1 font-semibold text-black">
                    Created At
                  </label>
                  <input
                    type="text"
                    id="createdAt"
                    name="createdAt"
                    value={eventData.createdAt || ""}
                    readOnly
                    className="w-full p-2 border border-gray-300 rounded-md text-black bg-gray-100 cursor-not-allowed"
                  />
                </div>

                {/* Current Image Preview */}
                {(eventData.image || newImageFile) && (
                  <div className="mb-4">
                    <label className="block mb-1 font-semibold text-black">
                      {newImageFile ? "New Image Preview" : "Current Image"}
                    </label>
                    <div className="relative w-full h-64 border border-gray-300 rounded-md overflow-hidden flex items-center justify-center bg-gray-50">
                      <img
                        src={newImageFile ? URL.createObjectURL(newImageFile) : eventData.image}
                        alt="Event"
                        className="max-w-full max-h-full object-contain"
                      />
                    </div>
                    {newImageFile && (
                      <button
                        type="button"
                        onClick={cancelNewImage}
                        className="mt-2 text-sm text-red-600 underline hover:text-red-800"
                      >
                        Remove Selected Image
                      </button>
                    )}
                  </div>
                )}

                {/* Upload New Image */}
                <div className="mb-6">
                  <label htmlFor="newImage" className="block mb-1 font-semibold text-black">
                    Upload New Image (optional)
                  </label>
                  <input
                    type="file"
                    id="newImage"
                    accept="image/*"
                    onChange={handleFileChange}
                    className="block w-full text-sm text-gray-900 border border-gray-300 rounded-lg cursor-pointer bg-gray-50 focus:outline-none file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                  />
                </div>

                {/* Save Button */}
                <button
                  onClick={handleSave}
                  disabled={saving}
                  className={`w-full py-3 rounded-md text-white font-semibold transition-colors duration-200 ${
                    saving ? "bg-gray-400 cursor-not-allowed" : "bg-blue-700 hover:bg-blue-800"
                  }`}
                >
                  {saving ? "Saving..." : "Save Changes"}
                </button>
              </div>
            )}
          </>
        )}

        {/* Confirmation Modal */}
        {showConfirmModal && (
          <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-xl p-6 w-full max-w-sm shadow-lg text-black">
              <h2 className="text-xl font-bold mb-4 text-center">Confirm Save Changes?</h2>
              <p className="mb-6 text-center text-gray-700">
                Are you sure you want to save the changes to this event? This action cannot be undone.
              </p>
              <div className="flex flex-col sm:flex-row justify-between gap-3">
                <button
                  onClick={() => setShowConfirmModal(false)}
                  className="flex-1 px-4 py-2 rounded-md bg-yellow-400 font-semibold hover:bg-yellow-500 transition-colors duration-200"
                  disabled={saving}
                >
                  Cancel
                </button>
                <button
                  onClick={confirmSave}
                  className="flex-1 px-4 py-2 rounded-md bg-[#002C84] text-white font-semibold hover:bg-blue-800 transition-colors duration-200"
                  disabled={saving}
                >
                  Confirm
                </button>
              </div>
            </div>
          </div>
        )}
                      <Navbar></Navbar>
      </div>
    </div>
  );
}