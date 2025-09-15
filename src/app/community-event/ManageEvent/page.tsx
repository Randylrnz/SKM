'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import { useSearchParams } from 'next/navigation';
import { doc, getDoc, collection, getDocs, query, where } from 'firebase/firestore';
import { db } from '@/app/Firebase/firebase';
import Navbar from '@/app/Components/Navbar'; // Ensure this import is correct
import RequireAuth from "@/app/Components/RequireAuth";

interface EventData {
  id: string;
  title: string;
  description: string;
  date: string;
  eventId: string; // Use eventId for consistency
  time: string;
  location: string;
  image: string;
}

interface EventRegistration {
  id: string;
  barangay: string;
  email: string;
  eventId: string; // Use eventId for consistency
  name: string;
  phone: string;
  status: string;
  submittedAt: string;
}

export default function CommunityEventPage() {
  const searchParams = useSearchParams();
  const eventId = searchParams.get('id');

  const [selectedEvent, setSelectedEvent] = useState<EventData | null>(null);
  const [loadingEvent, setLoadingEvent] = useState(true);
  const [eventError, setEventError] = useState<string | null>(null);

  // New state for event registrations
  const [eventRegistrations, setEventRegistrations] = useState<EventRegistration[]>([]);

  // Modal states
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editForm, setEditForm] = useState<EventData | null>(null);

  // Fetch single event
  useEffect(() => {
    async function fetchEvent() {
      if (!eventId) {
        setEventError('❌ No event ID provided in the URL');
        setLoadingEvent(false);
        return;
      }

      try {
        const eventRef = doc(db, 'events', eventId);
        const eventSnap = await getDoc(eventRef);

        if (eventSnap.exists()) {
          const eventData = {
            id: eventSnap.id,
            ...(eventSnap.data() as Omit<EventData, 'id'>),
          };
          setSelectedEvent(eventData);
          setEditForm(eventData);
        } else {
          setEventError(`❌ No event found for ID: ${eventId}`);
        }
      } catch (err) {
        setEventError('⚠️ Error fetching event.');
        console.error(err);
      } finally {
        setLoadingEvent(false);
      }
    }

    fetchEvent();
  }, [eventId]);

  // Fetch event registration data
  useEffect(() => {
    async function fetchEventRegistrations() {
      if (!eventId) return;

      try {
        // Fetch event registration data from 'eventsRegistration' collection
        const registrationsCol = collection(db, 'eventsRegistration');
        const registrationQuery = query(registrationsCol, where('eventId', '==', eventId)); // Using eventId consistently
        const registrationSnapshot = await getDocs(registrationQuery);

        if (!registrationSnapshot.empty) {
          const registrationList: EventRegistration[] = registrationSnapshot.docs.map(doc => ({
            id: doc.id,
            ...(doc.data() as Omit<EventRegistration, 'id'>),
          }));
          setEventRegistrations(registrationList);
        } else {
          console.log('No registrations found for this event.');
        }
      } catch (error) {
        console.error('Error fetching registration data:', error);
      }
    }

    fetchEventRegistrations();
  }, [eventId]);

  // Handle edit form change
  const handleEditChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    if (!editForm) return;
    setEditForm({ ...editForm, [e.target.name]: e.target.value });
  };

  const handleSave = () => {
    if (editForm) {
      setSelectedEvent(editForm);
      setIsEditModalOpen(false);
      alert('✅ Event updated locally (hook to Firestore for persistence)');
    }
  };

  // Handle image change for event edit form
  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!editForm) return;
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => {
      setEditForm({ ...editForm, image: reader.result as string });
    };
    reader.readAsDataURL(file);
  };

  return (
    <RequireAuth>
      <div>
        {/* Navbar */}
        <Navbar />

        <div className="ml-[260px] min-h-screen p-6 bg-[#e7f0fa] overflow-auto">
          {/* Header */}
          <div className="mb-6">
            <div className="mb-6 text-center sm:text-left">
              <h1 className="text-3xl font-semibold text-gray-800">Community Events</h1>
              <p className="text-lg text-gray-600 mt-1">
                The hub that connects kabataan with events and activities led by the SK Federation.
              </p>
            </div>

            {/* Loading / Error State */}
            {loadingEvent && (
              <div className="text-center text-gray-600 py-10">Loading event...</div>
            )}
            {eventError && (
              <div className="text-center text-red-600 py-10">{eventError}</div>
            )}

            {/* Event Info */}
            {!loadingEvent && !eventError && selectedEvent && (
              <div className="bg-white rounded-xl p-6 mb-8 shadow w-full">
                <div className="flex flex-col sm:flex-row gap-6">
                  <div className="w-full sm:w-[400px] sm:h-[250px] relative">
                    <Image
                      src={selectedEvent.image}
                      alt={selectedEvent.title}
                      fill
                      className="rounded-lg object-cover"
                    />
                  </div>
                  <div className="flex flex-col justify-between w-full">
                    <div>
                      <h2 className="text-2xl font-bold text-[#1167B1]">{selectedEvent.title}</h2>
                      <p className="text-gray-700 mt-2">{selectedEvent.description}</p>
                      <div className="mt-4 space-y-1 text-sm text-gray-600">
                        <div className="flex items-center">
                          <Image src="/CalendarIcon.svg" alt="Calendar Icon" width={20} height={20} className="mr-2" />
                          <p>
                            <strong>
                              {new Date(selectedEvent.date).toLocaleDateString("en-US", {
                                month: "long",
                                day: "numeric",
                                year: "numeric",
                              })}
                            </strong>
                          </p>
                        </div>
                        <div className="flex items-center">
                          <Image src="/ClockIcon.svg" alt="Clock Icon" width={20} height={20} className="mr-2" />
                          <p><strong>{selectedEvent.time}</strong></p>
                        </div>
                        <div className="flex items-center">
                          <Image src="/LocationIcon.svg" alt="Location Icon" width={20} height={20} className="mr-2" />
                          <p><strong>{selectedEvent.location}</strong></p>
                        </div>
                      </div>
                    </div>
                    <button
                      onClick={() => setIsEditModalOpen(true)}
                      className="mt-4 w-fit bg-[#1167B1] text-white px-4 py-2 rounded hover:bg-[#0e5795] transition"
                    >
                      Edit Event
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Event Registrations Table */}
          {selectedEvent && !loadingEvent && !eventError && (
            <div className="bg-white rounded-xl shadow p-6 mb-8">
              <div className="flex justify-between items-center mb-4 flex-wrap gap-2">
                <h3 className="text-xl font-semibold text-gray-800">Event Registrations</h3>
              </div>

              <div className="overflow-x-auto">
                <table className="min-w-full table-fixed text-sm">
                  <thead>
                    <tr className="bg-[#1167B1] text-white text-left">
                      <th className="px-4 py-2 w-[25%] whitespace-nowrap">Name</th>
                      <th className="px-4 py-2 w-[25%] whitespace-nowrap">Email</th>
                      <th className="px-4 py-2 w-[15%] whitespace-nowrap">Phone</th>
                      <th className="px-4 py-2 w-[15%] whitespace-nowrap">Barangay</th>
                      <th className="px-4 py-2 w-[20%] whitespace-nowrap">Submitted At</th>
                    </tr>
                  </thead>

                  <tbody>
                    {eventRegistrations.map((registration) => (
                      <tr key={registration.id} className="border-b">
                        <td className="px-4 py-3">{registration.name}</td>
                        <td className="px-4 py-3">{registration.email}</td>
                        <td className="px-4 py-3">{registration.phone}</td>
                        <td className="px-4 py-3">{registration.barangay}</td>
                        <td className="px-4 py-3">
                          {new Date(registration.submittedAt).toLocaleString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ✅ Edit Event Modal */}
          {isEditModalOpen && editForm && (
            <div className="fixed inset-0 bg-opacity-50 backdrop-blur-sm flex items-center justify-center z-60">
              <div className="bg-[#e7f0fa] rounded-2xl w-full max-w-5xl p-6 shadow-lg border-2 border-[#0A2F7A] relative max-h-[90vh] overflow-y-auto">
                <h2 className="text-3xl font-bold text-[#0A2F7A] mb-6 text-center mt-2">
                  Edit Event
                </h2>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Left: Event Image */}
                  <div className="flex flex-col items-center justify-start">
                    <label className="block text-[#0A2F7A] font-medium mb-2">Current Image</label>
                    <div className="border rounded-lg p-2 bg-white flex justify-center w-full h-[300px]">
                      <Image
                        src={editForm.image}
                        alt="Current Event"
                        width={500}
                        height={300}
                        className="object-contain rounded w-full h-full"
                      />
                    </div>

                    <div className="mt-3 w-full">
                      <label className="block text-[#0A2F7A] font-medium mb-1">
                        Choose Picture (optional)
                      </label>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => handleImageChange(e)}
                        className="w-full p-2 border rounded-lg bg-white"
                      />
                    </div>
                  </div>

                  {/* Right: Form Fields */}
                  <div className="space-y-4">
                    <div>
                      <label className="block text-[#0A2F7A] font-medium mb-1">Title</label>
                      <input
                        type="text"
                        name="title"
                        value={editForm.title}
                        onChange={handleEditChange}
                        className="w-full p-2 border rounded-lg bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[#0A2F7A] font-medium mb-1">Description</label>
                      <textarea
                        name="description"
                        value={editForm.description}
                        onChange={handleEditChange}
                        className="w-full p-2 border rounded-lg bg-white"
                        rows={3}
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[#0A2F7A] font-medium mb-1">Event Date</label>
                        <input
                          type="date"
                          name="date"
                          value={editForm.date}
                          onChange={handleEditChange}
                          className="w-full p-2 border rounded-lg bg-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[#0A2F7A] font-medium mb-1">Event Time</label>
                        <input
                          type="time"
                          name="time"
                          value={editForm.time}
                          onChange={handleEditChange}
                          className="w-full p-2 border rounded-lg bg-white"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[#0A2F7A] font-medium mb-1">Location</label>
                      <input
                        type="text"
                        name="location"
                        value={editForm.location}
                        onChange={handleEditChange}
                        className="w-full p-2 border rounded-lg bg-white"
                      />
                    </div>

                    <div className="flex gap-4 mt-4">
                      <button
                        onClick={handleSave}
                        className="bg-[#1167B1] text-white px-6 py-2 rounded-lg hover:bg-[#0e5295]"
                      >
                        Save
                      </button>
                      <button
                        onClick={() => setIsEditModalOpen(false)}
                        className="bg-gray-500 text-white px-6 py-2 rounded-lg"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </RequireAuth>
  );
}
