'use client';

import { useEffect, useState } from 'react';
import { db } from '@/app/Firebase/firebase'; // Adjust this path as needed
import { collection, getDocs, query, orderBy } from 'firebase/firestore';
import Image from 'next/image';
import Navbar from "../Components/Navbar";
import RequireAuth from "@/app/Components/RequireAuth";

interface EventData {
  id: string;
  date: string;       // formatted date (e.g., "Aug 13")
  year: string;       // year string (e.g., "2025")
  title: string;
  description: string;
  time: string;       // Raw time string from Firestore (e.g., "14:30")
  formattedTime: string; // Formatted time for display (e.g., "2:30 PM")
  location: string;
  attendees: number;
  image: string;
}

export default function CommunityEventPage() {
  const [events, setEvents] = useState<EventData[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchEvents() {
      setLoading(true);
      try {
        const eventsRef = collection(db, 'events');
        const q = query(eventsRef, orderBy('createdAt', 'desc')); // Order by createdAt descending
        const querySnapshot = await getDocs(q);

        const eventsData: EventData[] = [];

        querySnapshot.forEach((doc) => {
          const data = doc.data();

          const firestoreDate = data.date;
          let dateObj: Date | null = null;

          if (firestoreDate && firestoreDate.toDate) {
            dateObj = firestoreDate.toDate();
          } else if (typeof firestoreDate === 'string') {
            dateObj = new Date(`${firestoreDate}T00:00:00`);
            if (isNaN(dateObj.getTime())) {
                dateObj = null;
            }
          }

          const rawTime = data.time || 'TBA';

          const year = dateObj ? dateObj.getFullYear().toString() : 'TBA';
          const dateStr = dateObj
            ? dateObj.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
            : 'TBA';

          let formattedTimeStr = rawTime;
          if (rawTime !== 'TBA' && rawTime.match(/^\d{2}:\d{2}$/)) {
            try {
              const [hours, minutes] = rawTime.split(':').map(Number);
              const dummyDate = new Date(); // Use current date, only time matters here
              dummyDate.setHours(hours, minutes, 0, 0);
              formattedTimeStr = dummyDate.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
            } catch (e) {
              console.warn("Could not format time:", rawTime, e);
              formattedTimeStr = rawTime;
            }
          }

          eventsData.push({
            id: doc.id,
            date: dateStr,
            year: year,
            title: data.title || '',
            description: data.description || '',
            time: rawTime,
            formattedTime: formattedTimeStr,
            location: data.location || '',
            attendees: data.attendees || 0,
            image: data.image || '/testpic.jpg',
          });
        });

        setEvents(eventsData);
      } catch (error) {
        console.error('Error fetching events:', error);
      } finally {
        setLoading(false);
      }
    }

    fetchEvents();
  }, []);

  return (
    <RequireAuth>
      <div className="ml-[260px] min-h-screen p-6 bg-[#e7f0fa] overflow-auto">
        {/* Header */}
        <div className="mb-6">
          <div className="mb-6 text-center sm:text-left">
            <h1 className="text-3xl font-semibold text-gray-800">Community Events</h1>
            <p className="text-lg text-gray-600 mt-1">
              The hub that connects kabataan with events and activities led by the SK Federation.
            </p>
          </div>

          {loading && (
            <p className="text-gray-600 text-center text-xl animate-pulse">
              Loading events... ⏳
            </p>
          )}

          {!loading && (
            <div className="flex flex-col gap-4 w-full items-center">
              {events.length === 0 ? (
                <div className="w-full bg-white rounded-xl shadow-md p-6 flex flex-col justify-center items-center text-center h-auto min-h-[50vh]">
                  <div className="flex justify-center items-center mb-4">
                    <Image
                      src="/NoEventIcon.svg"
                      alt="No Events"
                      width={100}
                      height={100}
                      className="object-contain h-[200px] w-[200px] sm:h-[300px] sm:w-[300px] lg:h-[450px] lg:w-[450px]"
                    />
                  </div>
                  <h2 className="text-2xl font-semibold text-gray-800 mt-4">No Upcoming Events Yet! 😞</h2>
                  <p className="text-lg text-gray-600 mt-2 max-w-prose">
                    It looks quiet here. Be the first to create an event and connect with the community!
                  </p>
                  <a href="/community-event/CreateEvent">
                    <button className="mt-6 bg-[#08326A] text-white px-6 py-3 rounded-md w-fit hover:bg-[#0a3f85] transition-all duration-300">
                      + Create Event
                    </button>
                  </a>
                </div>
              ) : (
                events.map((event) => (
                  <div
                    key={event.id}
                    className="relative flex flex-col md:flex-row gap-4 w-full bg-white p-6 rounded-xl shadow-md items-center md:items-start transition-transform transform hover:scale-[1.01] duration-200"
                  >
                    <div className="flex flex-col items-center w-full md:w-24 flex-shrink-0 mb-4 md:mb-0">
                      <div className="text-[#08326A] font-bold text-xl">{event.date}</div>
                      <div className="text-[#08326A] font-bold text-3xl">{event.year}</div>
                    </div>

                    <div className="flex-1 flex flex-col md:flex-row justify-between items-center md:items-start gap-4 w-full">
                      <div className="flex flex-col gap-1 w-full text-center md:text-left">
                        <h2 className="text-xl font-bold text-[#08326A]">{event.title}</h2>
                        <p className="text-sm text-gray-700 max-w-prose mx-auto md:mx-0">{event.description}</p>

                        <div className="flex flex-col items-center md:items-start gap-2 mt-3 text-sm text-[#08326A]">
                          <span className="flex items-center gap-2">
                            <Image src="/LocationIcon.svg" alt="Location" width={18} height={18} className="w-4 h-4" />
                            {event.location}
                          </span>
                          <span className="flex items-center gap-2">
                            <Image src="/ClockIcon.svg" alt="Time" width={18} height={18} className="w-4 h-4" />
                            {event.formattedTime}
                          </span>
                          <span className="flex items-center gap-2">
                            <Image src="/PeopleGoingIcon.svg" alt="People" width={18} height={18} className="w-4 h-4" />
                            {event.attendees} Going
                          </span>
                        </div>

                        <a href={`/community-event/ManageEvent?id=${event.id}`} className="mt-4 w-fit mx-auto md:mx-0">
                          <button className="bg-[#08326A] text-white px-5 py-2 text-sm rounded-md hover:bg-[#0a3f85] transition-all duration-300">
                            Manage Event →
                          </button>
                        </a>
                      </div>

                      <div className="w-full md:w-72 h-48 rounded-lg overflow-hidden flex-shrink-0 mt-4 md:mt-0">
                        <Image
                          src={event.image}
                          alt={event.title}
                          width={288}
                          height={192}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {!loading && events.length > 0 && (
            <div className="fixed bottom-8 right-8 bg-[#08326A] text-white rounded-full p-4 shadow-2xl border-4 border-white hover:bg-[#0a3f85] transition-all duration-300 cursor-pointer flex items-center justify-center w-16 h-16 sm:w-20 sm:h-20">
              <a href="/community-event/CreateEvent" aria-label="Create Event">
                <Image src="/NewEvent.svg" alt="Create Event" width={32} height={32} className="w-8 h-8 sm:w-auto sm:h-auto" />
              </a>
            </div>
          )}
          <Navbar />
        </div>
      </div>
    </RequireAuth>
  );
}
