/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable prefer-const */
/* eslint-disable @next/next/no-img-element */
"use client";

import React, { useState } from "react";
import { db, storage } from "@/app/Firebase/firebase";
import {
  addDoc,
  collection,
  getDocs,
  query,
  where,
} from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import Navbar from "@/app/Components/Navbar"; // Import the Navbar
import RequireAuth from "@/app/Components/RequireAuth"; // Import RequireAuth component

const CreateAnnouncement = () => {
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [barangay, setBarangay] = useState("All");
  const [youthClassification, setYouthClassification] = useState("All");
  const [ageGroup, setAgeGroup] = useState("All");
  const [matchingFilterCount, setMatchingFilterCount] = useState(0);
  const [isPublishing, setIsPublishing] = useState(false); // To disable button during publish

  // Handle file change
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const uploadedFile = e.target.files[0];
      setFile(uploadedFile);
    }
  };

  // Remove image
  const removeImage = () => {
    setFile(null);
  };

  // Handle Filter Change and Update Matching Count
  const handleFilterChange = async () => {
    try {
      // Start with base query
      let q = collection(db, "members");

      let filters: any[] = [];

      if (barangay !== "All") {
        filters.push(where("barangay", "==", barangay));
      }
      if (youthClassification !== "All") {
        filters.push(where("youthClassification", "==", youthClassification));
      }
      if (ageGroup !== "All") {
        filters.push(where("ageGroup", "==", ageGroup));
      }

      let finalQuery;
      if (filters.length > 0) {
        finalQuery = query(q, ...filters);
      } else {
        finalQuery = q;
      }

      const snapshot = await getDocs(finalQuery);
      setMatchingFilterCount(snapshot.size);
    } catch (error) {
      console.error("Error fetching matching filters:", error);
    }
  };

  // Reset form fields
  const clearForm = () => {
    setTitle("");
    setBody("");
    setFile(null);
    setBarangay("All");
    setYouthClassification("All");
    setAgeGroup("All");
    setMatchingFilterCount(0);
  };

  // Handle Publish button click
  const handlePublish = async () => {
    if (!title || !body) {
      alert("Please enter a title and body for the announcement.");
      return;
    }

    const isConfirmed = window.confirm(
      "Are you sure you want to publish this announcement?"
    );
    if (!isConfirmed) {
      alert("Publish canceled");
      return;
    }

    setIsPublishing(true);
    let imageUrl = "";

    try {
      // 1. If there's a file, upload it to Firebase Storage
      if (file) {
        // Create a unique file name to prevent overwrites
        const imageRef = ref(storage, `announcements/${Date.now()}-${file.name}`);
        const snapshot = await uploadBytes(imageRef, file);
        imageUrl = await getDownloadURL(snapshot.ref);
      }

      // 2. Add the announcement data to the 'announcements' collection in Firestore
      const docRef = await addDoc(collection(db, "announcements"), {
        title,
        body,
        imageUrl, // This will be an empty string if no image is uploaded
        barangay,
        youthClassification,
        ageGroup,
        createdAt: new Date(), // Add a timestamp for when the announcement is published
      });

      alert(`Announcement published successfully with ID: ${docRef.id}`);
      clearForm(); // Clear the form after successful submission
    } catch (error) {
      console.error("Error publishing announcement: ", error);
      alert(
        "Failed to publish announcement. Please check the console for details."
      );
    } finally {
      setIsPublishing(false); // Re-enable the publish button
    }
  };

  return (
    <RequireAuth>
      <div className="ml-[260px] min-h-screen p-6 bg-[#e7f0fa] flex flex-col gap-8 overflow-auto">
        <Navbar /> {/* Navbar added here */}
        {/* Title Section */}
        <div className="title-section">
          <h1 className="text-3xl font-semibold text-black">
            Create Announcement
          </h1>
          <p className="text-lg text-gray-700 mt-1">
            Create a new announcement to notify the community based on selected
            filters.
          </p>
        </div>

        {/* Filter Audience by Demographics */}
        <div className="filter-section bg-white rounded-xl shadow-lg overflow-hidden p-6 flex flex-col gap-6">
          <h2 className="text-xl font-bold text-black">
            Filter Audience by Demographics
          </h2>
          <div className="filters flex flex-wrap gap-4 justify-between w-full">
            {/* Barangay Dropdown with Label */}
            <div className="flex flex-col flex-1 min-w-[220px]">
              <label
                htmlFor="barangay"
                className="text-base font-bold text-black mb-2"
              >
                Barangay
              </label>
              <select
                name="barangay"
                id="barangay"
                className="p-3 border rounded-lg border-gray-300 text-sm bg-[#D0EFFF] w-full"
                value={barangay}
                onChange={(e) => {
                  setBarangay(e.target.value);
                  handleFilterChange();
                }}
              >
                <option value="All">All</option>
                <option value="Barangka">Barangka</option>
                <option value="Calumpang">Calumpang</option>
                <option value="Concepcion I (Uno)">Concepcion I (Uno)</option>
                <option value="Concepcion II (Dos)">Concepcion II (Dos)</option>
                <option value="Fortune">Fortune</option>
                <option value="Industrial Valley Complex">
                  Industrial Valley Complex
                </option>
                <option value="Jesus de la Peña">Jesus de la Peña</option>
                <option value="Malanday">Malanday</option>
                <option value="Marikina Heights">Marikina Heights</option>
                <option value="Nangka">Nangka</option>
                <option value="Parang">Parang</option>
                <option value="San Roque">San Roque</option>
                <option value="Santa Elena">Santa Elena</option>
                <option value="Santo Niño">Santo Niño</option>
                <option value="Tañong">Tañong</option>
                <option value="Tumana">Tumana</option>
              </select>
            </div>

            {/* Youth Classification Dropdown with Label */}
            <div className="flex flex-col flex-1 min-w-[220px]">
              <label
                htmlFor="youthClassification"
                className="text-base font-bold text-black mb-2"
              >
                Youth Classification
              </label>
              <select
                name="youthClassification"
                id="youthClassification"
                className="p-3 border rounded-lg border-gray-300 text-sm bg-[#D0EFFF] w-full"
                value={youthClassification}
                onChange={(e) => {
                  setYouthClassification(e.target.value);
                  handleFilterChange();
                }}
              >
                <option value="All">All</option>
                <option value="In-School Youth">In-School Youth</option>
                <option value="Out-of-School Youth">Out-of-School Youth</option>
                <option value="Working Youth">Working Youth</option>
                <option value="Person with Disability">
                  Person with Disability
                </option>
                <option value="Children in Conflict w/ Law">
                  Children in Conflict w/ Law
                </option>
                <option value="Indigenous People">Indigenous People</option>
              </select>
            </div>

            {/* Age Group Dropdown with Label */}
            <div className="flex flex-col flex-1 min-w-[220px]">
              <label
                htmlFor="ageGroup"
                className="text-base font-bold text-black mb-2"
              >
                Age Group
              </label>
              <select
                name="ageGroup"
                id="ageGroup"
                className="p-3 border rounded-lg border-gray-300 text-sm bg-[#D0EFFF] w-full"
                value={ageGroup}
                onChange={(e) => {
                  setAgeGroup(e.target.value);
                  handleFilterChange();
                }}
              >
                <option value="All">All</option>
                <option value="Child Youth (15-17 yrs old)">
                  Child Youth (15-17 yrs old)
                </option>
                <option value="Core Youth (18-24 yrs old)">
                  Core Youth (18-24 yrs old)
                </option>
                <option value="Young Adult (25-30 yrs old)">
                  Young Adult (25-30 yrs old)
                </option>
              </select>
            </div>
          </div>

          {/* Matching Filter Count inside Filter Section */}
          <div className="matching-filter bg-[#D0EFFF] p-2 rounded-lg mt-2">
            <p className="text-black text-center">
              Matching Filter Count: {matchingFilterCount}
            </p>
          </div>
        </div>

        {/* Compose Notification */}
        <div className="compose-notification bg-white rounded-xl shadow-lg overflow-hidden p-6 flex-1">
          <h2 className="text-xl font-bold text-black">Compose Notification</h2>
          <div className="input-group mt-4">
            <label
              htmlFor="notification-title"
              className="block text-base font-bold text-black mb-2"
            >
              Title
            </label>
            <input
              id="notification-title"
              type="text"
              placeholder="Enter notification title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full p-3 border rounded-lg border-gray-300 text-sm bg-[#D0EFFF]"
            />
          </div>

          <div className="input-group mt-6">
            <label
              htmlFor="notification-body"
              className="block text-base font-bold text-black mb-2"
            >
              Body
            </label>
            <div className="relative">
              <textarea
                id="notification-body"
                placeholder="Enter notification body"
                value={body}
                onChange={(e) => setBody(e.target.value)}
                className="w-full p-3 border rounded-lg border-gray-300 resize-none text-sm bg-[#D0EFFF]"
                style={{ minHeight: "200px" }}
              />
            </div>
          </div>

          {/* Add Picture Button Below Body */}
          <div className="add-picture mt-4 flex justify-center items-center w-full">
            {!file ? (
              <button
                className="w-full text-black text-lg font-bold bg-[#D0EFFF] border border-[#204693] rounded-lg p-3 hover:bg-[#204693] hover:text-white flex justify-center items-center"
                onClick={() =>
                  document.getElementById("file-upload")?.click()
                }
              >
                <img
                  src="/AttachedFileIcon.svg"
                  alt="Attach File"
                  className="mr-2"
                  style={{ width: "20px", height: "20px" }}
                />
                + Add Picture
              </button>
            ) : (
              <div className="relative w-full max-w-full border border-[#D0EFFF] rounded-lg p-2 mt-4">
                <div className="relative w-full max-w-full">
                  <img
                    src={URL.createObjectURL(file)}
                    alt="uploaded-image"
                    className="w-full h-auto max-h-[500px] object-contain mx-auto"
                  />
                  <button
                    onClick={removeImage}
                    className="absolute top-2 right-2 bg-red-500 text-white rounded-full p-2 text-sm"
                  >
                    X
                  </button>
                </div>
              </div>
            )}
            <input
              id="file-upload"
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="hidden"
            />
          </div>

          <div className="buttons flex justify-end gap-4 mt-6">
            <button
              onClick={() => {
                clearForm();
                alert("Cancelled");
              }}
              className="px-6 py-2 bg-gray-300 text-black rounded-lg hover:bg-gray-400"
              disabled={isPublishing}
            >
              Cancel
            </button>
            <button
              onClick={handlePublish}
              className="px-6 py-2 bg-[#204693] text-white rounded-lg hover:bg-[#183b6c] disabled:bg-gray-400"
              disabled={isPublishing}
            >
              {isPublishing ? "Publishing..." : "Publish"}
            </button>
          </div>
        </div>
      </div>
    </RequireAuth>
  );
};

export default CreateAnnouncement;
