/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable @next/next/no-img-element */
'use client';

import { useState, useEffect, ChangeEvent } from 'react';
import { collection, query, where, getDocs, updateDoc, doc, getDoc } from 'firebase/firestore';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { db, auth } from '@/app/Firebase/firebase';
import { getStorage, ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import Navbar from '../Components/Navbar';

export default function UserProfile() {
  const [userData, setUserData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [defaultProfilePicture, setDefaultProfilePicture] = useState('/ExampleProfile.png');

  // Modal states
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);

  // Firestore reference for updating
  const [userDocId, setUserDocId] = useState<string | null>(null);

  // Restriction states
  const [canChangePicture, setCanChangePicture] = useState(true);
  const [daysLeft, setDaysLeft] = useState(0);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        try {
          const q = query(collection(db, 'adminUsers'), where('uid', '==', user.uid));
          const querySnapshot = await getDocs(q);

          if (!querySnapshot.empty) {
            const docSnap = querySnapshot.docs[0];
            setUserDocId(docSnap.id);
            const data = docSnap.data();
            setUserData(data);

            if (data.profilePictureUrl) {
              setDefaultProfilePicture(data.profilePictureUrl);
            }

            if (data.lastProfileUpload) {
              const lastUpload = data.lastProfileUpload.toDate();
              const now = new Date();
              const diffInMs = now.getTime() - lastUpload.getTime();
              const diffInDays = diffInMs / (1000 * 60 * 60 * 24);

              if (diffInDays < 90) {
                setCanChangePicture(false);
                setDaysLeft(90 - Math.floor(diffInDays));
              } else {
                setCanChangePicture(true);
                setDaysLeft(0);
              }
            }
          } else {
            console.log('No such user document!');
            setUserData(null);
          }
        } catch (error) {
          console.error('Error fetching user data:', error);
        } finally {
          setLoading(false);
        }
      } else {
        setUserData(null);
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  const handleLogout = async () => {
    await signOut(auth);
    window.location.href = '/'; // Redirect to login
  };

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    if (event.target.files && event.target.files[0]) {
      const file = event.target.files[0];

      // ✅ File size limit (2 MB)
      const maxSize = 2 * 1024 * 1024;
      if (file.size > maxSize) {
        alert("File size exceeds 2 MB. Please upload a smaller file.");
        event.target.value = "";
        return;
      }

      const user = auth.currentUser;
      if (!user) return;

      const userRef = doc(db, "users", user.uid);
      const userSnap = await getDoc(userRef);

      if (userSnap.exists()) {
        const userData = userSnap.data();
        const lastUpload = userData.lastProfileUpload?.toDate();

        if (lastUpload) {
          const now = new Date();
          const diffInMs = now.getTime() - lastUpload.getTime();
          const diffInDays = diffInMs / (1000 * 60 * 60 * 24);

          if (diffInDays < 90) {
            alert(
              `You can only change your profile picture every 3 months. Please wait ${
                90 - Math.floor(diffInDays)
              } more days.`
            );
            event.target.value = "";
            return;
          }
        }
      }

      // ✅ If allowed, set preview and show modal
      setSelectedImage(file);
      const imageUrl = URL.createObjectURL(file);
      setPreviewImage(imageUrl);
      setShowModal(true);
    }
  };

  const handleConfirmChange = async () => {
    if (!selectedImage || !userDocId) return;

    try {
      const storage = getStorage();
      const storageRef = ref(storage, `adminUsers/${userDocId}_${selectedImage.name}`);

      // Upload file
      await uploadBytes(storageRef, selectedImage);

      // Get download URL
      const downloadURL = await getDownloadURL(storageRef);

      // Update Firestore with new profile picture URL + timestamp
      const userRef = doc(db, 'adminUsers', userDocId);
      await updateDoc(userRef, {
        profilePictureUrl: downloadURL,
        lastProfileUpload: new Date(),
      });

      // Update local state
      setDefaultProfilePicture(downloadURL);
      setSelectedImage(null);
      setPreviewImage(null);
      setShowModal(false);

      // Restrict uploads again for 90 days
      setCanChangePicture(false);
      setDaysLeft(90);

      console.log('Profile picture updated successfully!');
    } catch (error) {
      console.error('Error uploading image:', error);
    }
  };

  const handleCancelChange = () => {
    setSelectedImage(null);
    setPreviewImage(null);
    setShowModal(false);
  };

  if (loading) {
    return (
      <div className="ml-[260px] min-h-screen p-6 bg-[#e7f0fa] flex items-center justify-center">
        <h2 className="text-2xl font-bold text-[#1167B1]">Loading Profile...</h2>
      </div>
    );
  }

  if (!userData) {
    return (
      <div className="ml-[260px] min-h-screen p-6 bg-[#e7f0fa] flex items-center justify-center">
        <h2 className="text-2xl font-bold text-red-600">User not found.</h2>
      </div>
    );
  }

  return (
    <div className="ml-[260px] min-h-screen bg-[#e7f0fa] p-8 overflow-auto">
      {/* Greeting Header */}
      <div className="flex justify-between items-start mb-8">
        <div>
          <h2 className="text-xl text-gray-700">Kamusta!</h2>
          <h1 className="text-4xl font-bold text-[#1167B1]">{userData.name}</h1>
        </div>
        <button
          onClick={handleLogout}
          className="bg-red-600 hover:bg-red-700 text-white px-5 py-2 rounded-md shadow-md text-lg"
        >
          Logout
        </button>
      </div>

      {/* Main Layout */}
      <div className="flex flex-col lg:flex-row gap-8">
        {/* Profile Card */}
        <div className="bg-white rounded-lg shadow-lg p-6 flex flex-col items-center w-full lg:w-1/3 relative group"> 
          <div className="relative group">
            <img
              src={defaultProfilePicture}
              alt="Profile"
              className="w-80 h-80 rounded-lg shadow-md object-cover border"
            />

            {/* Upload Icon OR Days Left */}
            {canChangePicture ? (
              <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
                <label htmlFor="file-upload" className="cursor-pointer">
                  <img src="/ImageUpload.svg" alt="Upload Icon" width={40} height={40} />
                </label>
                <input
                  id="file-upload"
                  type="file"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </div>
            ) : (
              <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
                <span className="bg-gray-700 text-white text-xs px-2 py-1 rounded-md shadow">
                  ⏳ {daysLeft} days left
                </span>
              </div>
            )}
          </div>

          <div className="mt-6 text-center">
            <h2 className="text-2xl font-bold text-[#1167B1] uppercase">{userData.name}</h2>
            <p className="text-md font-semibold">{userData.skId}</p>
            <p className="text-2xl font-semibold mt-4 text-[#1167B1]">{userData.position}</p>
          </div>

          {/* Color Buttons */}
          <div className="flex gap-3 mt-6 w-full">
            <button className="flex-1 h-12 rounded-md bg-[#004AAD] text-white font-semibold text-base">
              ID Card
            </button>
            <a
              href="/user/Security"
              className="flex-1 h-12 flex items-center justify-center rounded-md bg-[#E11D48] text-white font-semibold text-base"
            >
              Security
            </a>
            <a
              href="/user/ActivityLog"
              className="flex-1 h-12 flex items-center justify-center rounded-md bg-[#FACC15] text-black font-semibold text-base"
            >
              Activity Log
            </a>
          </div>
        </div>

        {/* Right Column (Personal Info + Notifications) */}
        <div className="flex flex-col gap-8 w-full lg:w-2/3">
          {/* Personal Info */}
          <div className="bg-white rounded-lg shadow-lg">
            <h3 className="bg-[#1167B1] text-white px-5 py-3 rounded-t-lg font-semibold text-lg">
              PERSONAL INFORMATION
            </h3>
            <div className="p-6 text-gray-700 text-base space-y-2">
              <p><strong>Barangay:</strong> {userData.barangay}</p>
              <p><strong>Gender:</strong> {userData.gender}</p>
              <p><strong>Email:</strong> {userData.email}</p>
              <p><strong>Birthday:</strong> {userData.birthday}</p>
              <p><strong>Civil Status:</strong> {userData.civilStatus}</p>
              <p><strong>Phone Number:</strong> {userData.phoneNumber}</p>
            </div>
          </div>

          {/* Notifications */}
          <div className="bg-white rounded-lg shadow-lg">
            <h3 className="bg-[#1167B1] text-white px-5 py-3 rounded-t-lg font-semibold text-lg">
              NOTIFICATIONS
            </h3>
            <div className="p-6 text-[#0e4d85] font-medium text-base space-y-3">
              <p><em>New Job Opportunity Posted!</em></p>
              <p><em>New Scholarship Alert!</em></p>
              <p><em>Upcoming Event: Youth Empowerment Summit 2025</em></p>
              <p><em>New Message from Community Chat</em></p>
              <p><em>New Message from Community Chat</em></p>
            </div>
          </div>
        </div>
      </div>

      {/* Modal for confirming profile picture */}
      {showModal && (
        <div className="fixed inset-0 bg-opacity-30 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="bg-[#e7f0fa] rounded-2xl w-[450px] p-6 shadow-lg flex flex-col items-center border-2 border-[#0A2F7A]">
            {/* Title */}
            <h2 className="text-2xl font-bold text-[#0A2F7A] mb-2">Change Profile Picture</h2>
            
            {/* Subtitle */}
            <p className="text-gray-700 text-sm mb-4 text-center">
              Are you sure do you want to change your profile picture? You can only change your profile picture once every 3 months.
            </p>
            
            {/* Preview Box */}
            <div className="w-56 h-56 bg-gray-300 rounded-lg mb-6 flex items-center justify-center">
              {previewImage ? (
                <img
                  src={previewImage}
                  alt="Selected Preview"
                  className="w-full h-full object-cover rounded-lg border shadow"
                />
              ) : null}
            </div>
            
            {/* Buttons */}
            <div className="flex w-full">
              <button
                onClick={handleCancelChange}
                className="flex-1 py-3 bg-gray-300 text-black font-semibold rounded-lg hover:bg-gray-400 mr-2"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmChange}
                className="flex-1 py-3 bg-[#1167B1] text-white font-semibold rounded-lg hover:bg-[#0d4c8b] ml-2"
              >
                Proceed
              </button>
            </div>
          </div>
        </div>
      )}

      <Navbar />
    </div>
  );
}
