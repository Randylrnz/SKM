'use client';

import { useState } from 'react';
import Navbar from "../../Components/Navbar";
import { db, storage } from '@/app/Firebase/firebase'; // Adjust the import path as needed
import { collection, doc, setDoc } from "firebase/firestore"; 
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";

interface EventData {
  eventId: string;
  title: string;
  description: string;
  date: string;
  eventTime: string;
  deadline: string;
  location: string;
  capacity: string;
  image: string;
  time: string;
  createdAt: string;
  tags: string[]; // Added for youth classification
}

export default function CommunityEventCreate() {
  const [formData, setFormData] = useState<EventData>({
    eventId: '',
    title: '',
    description: '',
    date: '',
    eventTime: '',
    deadline: '',
    location: '',
    capacity: '',
    image: '',
    time: '',
    createdAt: '',
    tags: [], // initialize tags as empty array
  });

  const [file, setFile] = useState<File | null>(null);
  const [errors, setErrors] = useState<{ [key: string]: string }>({});
  const [showConfirmationModal, setShowConfirmationModal] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  const youthCategories = [
    'In-School Youth',
    'Out-of-School Youth',
    'Working Youth',
    'Person w/ Disability',
    'Children in Conflict with Law',
    'Indigenous People'
  ];

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });

    if (value) {
      setErrors((prevErrors) => ({ ...prevErrors, [name]: '' }));
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      setFile(selectedFile);
    }
  };

  const handleDeletePhoto = () => {
    if (window.confirm('Are you sure you want to delete this photo?')) {
      setFile(null);
    }
  };

  const handleTagChange = (tag: string) => {
    setFormData((prev) => {
      if (prev.tags.includes(tag)) {
        return { ...prev, tags: prev.tags.filter(t => t !== tag) };
      } else {
        return { ...prev, tags: [...prev.tags, tag] };
      }
    });
  };

  const handleCancelConfirmation = () => {
    setShowConfirmationModal(false);
  };

  const handleConfirmUpload = async () => {
    const formErrors: { [key: string]: string } = {};
    if (!formData.title) formErrors.title = 'Title is required';
    if (!formData.description) formErrors.description = 'Description is required';
    if (!formData.date) formErrors.date = 'Event Date is required';
    if (!formData.eventTime) formErrors.eventTime = 'Event Time is required';
    if (!formData.deadline) formErrors.deadline = 'Deadline for Registration is required';
    if (!formData.location) formErrors.location = 'Location is required';
    if (!formData.capacity) formErrors.capacity = 'Capacity is required';
    if (formData.tags.length === 0) formErrors.tags = 'At least one category must be selected';

    if (Object.keys(formErrors).length > 0) {
      setErrors(formErrors);
      setShowConfirmationModal(false);
      return;
    }

    setIsUploading(true);
    setShowConfirmationModal(false);

    try {
      let imageUrl = '';
      if (file) {
        const storageRef = ref(storage, `event-images/${Date.now()}_${file.name}`);
        await uploadBytes(storageRef, file);
        imageUrl = await getDownloadURL(storageRef);
      }

      const newEventId = Date.now().toString();

      const completeEventData = {
        ...formData,
        eventId: newEventId,
        image: imageUrl,
        time: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
        createdAt: new Date().toLocaleString('en-GB', {
          timeZone: 'Asia/Singapore',
          hour12: true,
          day: '2-digit',
          month: 'long',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        }).replace(',', ' at'),
      };

      await setDoc(doc(db, "events", newEventId), completeEventData);

      setShowSuccessModal(true);

      setTimeout(() => {
        setFormData({
          eventId: '',
          title: '',
          description: '',
          date: '',
          eventTime: '',
          deadline: '',
          location: '',
          capacity: '',
          image: '',
          time: '',
          createdAt: '',
          tags: [],
        });
        setFile(null);
        setShowSuccessModal(false);
      }, 2000);
    } catch (error) {
      console.error("Error uploading event: ", error);
    } finally {
      setIsUploading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setShowConfirmationModal(true);
  };

  return (
    <div className="ml-[260px] min-h-screen bg-[#e7f0fa] overflow-auto">
      <div className="p-6">
        <div className="mb-6">
          <h1 className="text-3xl font-semibold text-gray-800">Community Events</h1>
          <p className="text-lg text-gray-600 mt-1">
            The hub that connects kabataan with career opportunities and employers.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-wrap gap-6">
          {/* Column 1: Event Details */}
          <div className="bg-white rounded-xl shadow-md p-6 flex-1 min-w-[400px] max-w-[800px]">
            <h2 className="text-xl font-semibold text-gray-800 mb-4">Post Details</h2>

            {/* Title */}
            <div className="mb-4">
              <label className="block text-sm font-semibold text-[#08326A] mb-1">Title</label>
              <input
                type="text"
                name="title"
                value={formData.title}
                onChange={handleInputChange}
                className={`w-full bg-[#D4EEFF] rounded-md p-2 text-sm outline-none shadow-sm ${
                  errors.title ? 'border-2 border-red-500' : ''
                }`}
                placeholder="e.g., Dental Mission"
                required
              />
              {errors.title && <p className="text-red-500 text-xs mt-1">{errors.title}</p>}
            </div>

            {/* Description */}
            <div className="mb-4">
              <label className="block text-sm font-semibold text-[#08326A] mb-2">Event Description</label>
              <textarea
                name="description"
                value={formData.description}
                onChange={handleInputChange}
                rows={3}
                className={`w-full bg-[#D4EEFF] rounded-md p-2 text-sm outline-none resize-none shadow-sm ${
                  errors.description ? 'border-2 border-red-500' : ''
                }`}
                placeholder="Write a brief description of the event..."
                required
              />
              {errors.description && <p className="text-red-500 text-xs mt-1">{errors.description}</p>}
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
              {/* Event Date */}
              <div>
                <label className="block text-sm font-semibold text-[#08326A] mb-2">Event Date</label>
                <input
                  type="date"
                  name="date"
                  value={formData.date}
                  onChange={handleInputChange}
                  className={`w-full bg-[#D4EEFF] rounded-md p-2 text-sm outline-none shadow-sm ${errors.date ? 'border-2 border-red-500' : ''}`}
                  required
                />
                {errors.date && <p className="text-red-500 text-xs mt-1">{errors.date}</p>}
              </div>
              {/* Event Time */}
              <div>
                <label className="block text-sm font-semibold text-[#08326A] mb-2">Event Time</label>
                <input
                  type="time"
                  name="eventTime"
                  value={formData.eventTime}
                  onChange={handleInputChange}
                  className={`w-full bg-[#D4EEFF] rounded-md p-2 text-sm outline-none shadow-sm ${errors.eventTime ? 'border-2 border-red-500' : ''}`}
                  required
                />
                {errors.eventTime && <p className="text-red-500 text-xs mt-1">{errors.eventTime}</p>}
              </div>
            </div>

            {/* Deadline */}
            <div className="mb-4">
              <label className="block text-sm font-semibold text-[#08326A] mb-2">Deadline for Registration</label>
              <input
                type="date"
                name="deadline"
                value={formData.deadline}
                onChange={handleInputChange}
                className={`w-full bg-[#D4EEFF] rounded-md p-2 text-sm outline-none shadow-sm ${errors.deadline ? 'border-2 border-red-500' : ''}`}
                required
              />
              {errors.deadline && <p className="text-red-500 text-xs mt-1">{errors.deadline}</p>}
            </div>

            {/* Location */}
            <div className="mb-4">
              <label className="block text-sm font-semibold text-[#08326A] mb-1">Location</label>
              <input
                type="text"
                name="location"
                value={formData.location}
                onChange={handleInputChange}
                className={`w-full bg-[#D4EEFF] rounded-md p-2 text-sm outline-none shadow-sm ${errors.location ? 'border-2 border-red-500' : ''}`}
                placeholder="e.g., City Hall, Quezon City"
                required
              />
              {errors.location && <p className="text-red-500 text-xs mt-1">{errors.location}</p>}
            </div>

            {/* Capacity */}
            <div className="mb-4">
              <label className="block text-sm font-semibold text-[#08326A] mb-1">Capacity</label>
              <input
                type="number"
                name="capacity"
                value={formData.capacity}
                onChange={handleInputChange}
                className={`w-full bg-[#D4EEFF] rounded-md p-2 text-sm outline-none shadow-sm ${errors.capacity ? 'border-2 border-red-500' : ''}`}
                placeholder="e.g., 50"
                required
              />
              {errors.capacity && <p className="text-red-500 text-xs mt-1">{errors.capacity}</p>}
            </div>

            {/* Tags */}
            <div className="mb-4">
              <label className="block text-sm font-semibold text-[#08326A] mb-2">Youth Classification (Tag one or more)</label>
              <div className="flex flex-wrap gap-2">
                {youthCategories.map((category) => (
                  <button
                    type="button"
                    key={category}
                    onClick={() => handleTagChange(category)}
                    className={`px-3 py-1 rounded-full border ${
                      formData.tags.includes(category)
                        ? 'bg-[#1167B1] text-white border-[#1167B1]'
                        : 'bg-white text-gray-800 border-gray-300'
                    } transition`}
                  >
                    {category}
                  </button>
                ))}
              </div>
              {errors.tags && <p className="text-red-500 text-xs mt-1">{errors.tags}</p>}
            </div>
          </div>

          {/* Column 2: Media Upload */}
          <div className="bg-white rounded-xl shadow-md p-6 flex-1 min-w-[400px] max-w-[800px]">
            <h2 className="text-xl font-semibold text-gray-800 mb-2">Media</h2>
            <p className="text-sm text-gray-600 mb-4">Share photos about the event.</p>

            <div className="flex justify-center items-center w-full">
              {!file ? (
                <button
                  type="button"
                  className="w-full bg-[#11459B] text-white font-semibold text-lg py-3 rounded-md hover:bg-[#0d3b85] transition duration-300 ease-in-out"
                  onClick={() => document.getElementById("file-upload")?.click()}
                  aria-label="Upload event picture"
                >
                  + Add Picture
                </button>
              ) : (
                <div className="relative w-full h-[450px] border border-[#D0EFFF] rounded-xl overflow-hidden bg-gray-100">
                  <img
                    src={URL.createObjectURL(file)}
                    alt="Uploaded event"
                    className="w-full h-full object-contain"
                  />
                  <button
                    type="button"
                    onClick={handleDeletePhoto}
                    className="absolute top-2 right-2 bg-red-500 text-white rounded-full p-1.5 leading-none hover:bg-red-600 transition"
                    aria-label="Delete photo"
                  >
                    &#x2715;
                  </button>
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
          </div>
          
          {/* Submit Button */}
          <div className="w-full mt-2">
            <button
              type="submit"
              className="w-full bg-[#11459B] text-white font-semibold text-lg py-3 rounded-md hover:bg-[#0d3b85] transition disabled:bg-gray-500 disabled:cursor-not-allowed"
              disabled={isUploading}
            >
              {isUploading ? 'Publishing...' : 'Publish'}
            </button>
          </div>
        </form>
      </div>

      {/* Confirmation Modal */}
      {showConfirmationModal && (
        <div className="fixed inset-0 bg-black bg-opacity-30 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl w-full max-w-md p-8 shadow-lg border border-[#0A2F7A]">
            <h2 className="text-2xl font-bold text-[#0A2F7A] mb-4 text-center">
              Are you sure you want to publish this event?
            </h2>
            <p className="text-sm text-gray-600 text-center mb-6">
              This action cannot be undone.
            </p>

            <div className="flex justify-center gap-4">
              <button
                onClick={handleCancelConfirmation}
                className="w-full bg-[#FCD116] text-black text-lg font-bold py-3 rounded-md hover:bg-yellow-400 transition"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmUpload}
                className="w-full bg-[#1167B1] text-white text-lg font-bold py-3 rounded-md hover:bg-[#0e5290] transition"
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Success Modal */}
      {showSuccessModal && (
        <div className="fixed inset-0 bg-black bg-opacity-30 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl w-full max-w-md p-8 shadow-lg border border-[#0A2F7A] relative">
            <h2 className="text-3xl font-bold text-center text-[#0A2F7A]">
              Event has been posted!
            </h2>
          </div>
        </div>
      )}

      <Navbar />
    </div>
  );
}
