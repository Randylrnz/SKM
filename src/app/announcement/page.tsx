"use client";

import { useState, useEffect } from "react";
import { db } from "@/app/Firebase/firebase";
import { collection, getDocs, query, orderBy, Timestamp, updateDoc, doc, deleteDoc } from "firebase/firestore";
import { getAuth, User } from "firebase/auth";
import Image from "next/image";
import Navbar from "../Components/Navbar";
import RequireAuth from "@/app/Components/RequireAuth"; // Import RequireAuth component

interface Announcement {
  id: string;
  title: string;
  description: string;
  imageUrl?: string;
  createdAt: Timestamp;
  archived: boolean;
  body: string;
  ageGroup: string;
  barangay: string;
  youthClassification: string;
}

type FilterStatus = "all-active" | "week" | "monthly" | "all-archived";

export default function AnnouncementPage() {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState<FilterStatus>("all-active");
  const [currentPage, setCurrentPage] = useState(1);
  const [user, setUser] = useState<User | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedAnnouncement, setSelectedAnnouncement] = useState<Announcement | null>(null);
  const itemsPerPage = 8;
  const auth = getAuth();

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged((user) => {
      if (user) {
        setUser(user);
        fetchAnnouncements();
      } else {
        setUser(null);
      }
    });

    return () => unsubscribe();
  }, [auth]);

  useEffect(() => {
    if (user) {
      fetchAnnouncements();
    }
  }, [user]);

  const fetchAnnouncements = async () => {
    try {
      setLoading(true);
      const announcementsRef = collection(db, "announcements");
      const q = query(announcementsRef, orderBy("createdAt", "desc"));
      const querySnapshot = await getDocs(q);

      const fetchedAnnouncements: Announcement[] = [];
      const currentDate = new Date();
      const oneMonthAgo = new Date(currentDate.getTime() - 30 * 24 * 60 * 60 * 1000);

      for (const docSnap of querySnapshot.docs) {
        const data = docSnap.data();
        const createdAt = data.createdAt?.toDate();

        let archived = data.archived || false;
        if (createdAt && createdAt < oneMonthAgo && !archived) {
          archived = true;
          await updateDoc(doc(db, "announcements", docSnap.id), { archived: true });
        }

        fetchedAnnouncements.push({
          id: docSnap.id,
          title: data.title || "",
          description: data.description || "",
          imageUrl: data.imageUrl,
          body: data.body || "",
          createdAt: data.createdAt as Timestamp,
          archived,
          ageGroup: data.ageGroup || "All",
          barangay: data.barangay || "All",
          youthClassification: data.youthClassification || "All",
        });
      }

      setAnnouncements(fetchedAnnouncements);
    } catch (error) {
      console.error("Error fetching announcements:", error);
    } finally {
      setLoading(false);
    }
  };

  const getFilteredAnnouncements = () => {
    const currentDate = new Date();
    const oneWeekAgo = new Date(currentDate.getTime() - 7 * 24 * 60 * 60 * 1000);
    const oneMonthAgo = new Date(currentDate.getTime() - 30 * 24 * 60 * 60 * 1000);

    return announcements.filter((announcement) => {
      const createdAt = announcement.createdAt.toDate();

      switch (filterStatus) {
        case "all-active":
          return !announcement.archived;
        case "week":
          return !announcement.archived && createdAt >= oneWeekAgo;
        case "monthly":
          return !announcement.archived && createdAt >= oneMonthAgo;
        case "all-archived":
          return announcement.archived;
        default:
          return true;
      }
    });
  };

  const filteredAnnouncements = getFilteredAnnouncements();

  const displayedAnnouncements = filteredAnnouncements.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );


  const handleDeleteAnnouncement = async (id: string) => {
    try {
      const confirmDelete = window.confirm("Are you sure you want to delete this announcement?");
      if (confirmDelete) {
        await deleteDoc(doc(db, "announcements", id));
        setAnnouncements(prevAnnouncements => prevAnnouncements.filter(announcement => announcement.id !== id));
      }
    } catch (error) {
      console.error("Error deleting announcement:", error);
    }
  };

  const totalPages = Math.ceil(filteredAnnouncements.length / itemsPerPage);

  const handleAnnouncementClick = (announcement: Announcement) => {
    setSelectedAnnouncement(announcement);
    setIsModalOpen(true);
  };

  return (
    <RequireAuth>
      <div className="ml-[260px] min-h-screen p-6 bg-[#e7f0fa] flex flex-col gap-8 overflow-auto">
        <Navbar />
        <div className="title-section">
          <h1 className="text-3xl font-semibold text-black">Announcement</h1>
          <p className="text-lg text-gray-700 mt-1">
            The central hub for sending important announcements and updates ensuring the community stays informed.
          </p>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-md mb-1 flex flex-col gap-8">
          <div className="flex justify-between items-center">
            <h2 className="text-2xl font-semibold text-black">List of Announcements</h2>
            <div className="relative">
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value as FilterStatus)}
                className="bg-[#2563eb] text-white px-4 py-2 rounded-lg border-none outline-none cursor-pointer appearance-none pr-8"
              >
                <option value="all-active">Status: All Active</option>
                <option value="week">Status: This Week</option>
                <option value="monthly">Status: This Month</option>
                <option value="all-archived">Status: All Archived</option>
              </select>
              <div className="absolute right-2 top-1/2 transform -translate-y-1/2 pointer-events-none">
                <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </div>
            </div>
          </div>

          {loading ? (
            <div className="flex justify-center items-center h-64">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#08326A]"></div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {displayedAnnouncements.map((announcement) => (
                <div
                  key={announcement.id}
                  className="bg-white rounded-lg shadow-md overflow-hidden hover:shadow-lg transition-shadow"
                  onClick={() => handleAnnouncementClick(announcement)}
                >
                  {announcement.imageUrl && (
                    <div className="relative h-48 w-full">
                      <Image
                        src={announcement.imageUrl || "/placeholder.svg"}
                        alt={announcement.title}
                        fill
                        className="object-cover"
                      />
                    </div>
                  )}
                  <div className="p-4">
                    <h3 className="font-semibold text-lg text-black mb-2 line-clamp-2">{announcement.title}</h3>
                    <p className="text-gray-600 text-sm line-clamp-3">{announcement.description}</p>
                    <div className="mt-3 flex justify-between items-center">
                      <span className="text-xs text-gray-500">{announcement.createdAt.toDate().toLocaleDateString()}</span>
                      <div className="flex items-center space-x-2">
                        {announcement.archived && (
                          <span className="bg-red-100 text-red-800 text-xs px-2 py-1 rounded-full">Archived</span>
                        )}
                        <button
                          onClick={() => handleDeleteAnnouncement(announcement.id)}
                          className="bg-red-500 text-white text-xs px-2 py-1 rounded-full hover:bg-red-600"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="flex justify-end items-center mt-4 space-x-2">
            <button
              className={`px-4 py-2 text-white rounded-md ${currentPage === 1 ? 'bg-gray-500 cursor-not-allowed' : 'bg-[#1167B1] hover:bg-[#0A4F9E]'}`}
              onClick={() => setCurrentPage(currentPage - 1)}
              disabled={currentPage === 1}
            >
              Prev
            </button>

            <div className="flex gap-2">
              {[...Array(totalPages)].map((_, index) => (
                <button
                  key={index}
                  className={`px-4 py-2 text-sm rounded-md ${currentPage === index + 1 ? 'bg-[#1167B1] text-white' : 'bg-white text-[#1167B1] border border-[#1167B1] hover:bg-[#EFF8FF]'}`}
                  onClick={() => setCurrentPage(index + 1)}
                >
                  {index + 1}
                </button>
              ))}
            </div>

            <button
              className={`px-4 py-2 text-white rounded-md ${currentPage === totalPages ? 'bg-gray-500 cursor-not-allowed' : 'bg-[#1167B1] hover:bg-[#0A4F9E]'}`}
              onClick={() => setCurrentPage(currentPage + 1)}
              disabled={currentPage === totalPages}
            >
              Next
            </button>
          </div>

          {!loading && displayedAnnouncements.length === 0 && (
            <div className="text-center py-12">
              <p className="text-gray-500 text-lg">No announcements found for the selected filter.</p>
            </div>
          )}
        </div>

        {/* Modal for Displaying Announcement Details */}
        {isModalOpen && selectedAnnouncement && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg p-6 w-full max-w-md transform transition-all scale-100 hover:scale-105 duration-300 shadow-lg">
              <h3 className="text-xl font-semibold mb-4">{selectedAnnouncement.title}</h3>

              {/* Image Display */}
              <div className="relative w-full h-[500px] max-w-full">
                <Image
                  src={selectedAnnouncement.imageUrl || "/placeholder.svg"}
                  alt={selectedAnnouncement.title}
                  fill
                  className="object-contain mx-auto"
                />
              </div>

              {/* Description */}
              <p className="text-lg mt-4">{selectedAnnouncement.body}</p>

              {/* Announcement Details */}
              <div className="mt-4 text-sm text-gray-500">
                <p><strong>Age Group:</strong> {selectedAnnouncement.ageGroup}</p>
                <p><strong>Barangay:</strong> {selectedAnnouncement.barangay}</p>
                <p><strong>Youth Classification:</strong> {selectedAnnouncement.youthClassification}</p>
                <p><strong>Created At:</strong> {new Date(selectedAnnouncement.createdAt.seconds * 1000).toLocaleString()}</p>
              </div>

              {/* Close Button */}
              <div className="flex justify-end mt-4">
                <button
                  className="px-6 py-2 bg-[#08326A] text-white rounded-md hover:bg-[#0a3f85] text-center"
                  onClick={() => setIsModalOpen(false)} // Close the modal
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}

        <div className="fixed bottom-8 right-8 bg-[#08326A] text-white rounded-full p-5 shadow-2xl border-4 border-white hover:bg-[#0a3f85] transition cursor-pointer flex items-center justify-center w-24 h-24">
          <a href="/announcement/createannouncement" aria-label="Make Announcement" className="relative">
            <div className="flex items-center justify-center w-24 h-24 bg-[#08326A] rounded-full hover:bg-[#0a3f85] transition border-4 border-white shadow-2xl">
              <svg className="w-12 h-12 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" />
              </svg>
            </div>
          </a>
        </div>
      
      </div>
    </RequireAuth>
  );
}
