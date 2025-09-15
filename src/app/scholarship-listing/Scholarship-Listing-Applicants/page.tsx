/* eslint-disable @typescript-eslint/no-explicit-any */
"use client"; // Ensure this component is rendered client-side

import { useState, useEffect } from 'react';
import { db } from "@/app/Firebase/firebase";
import { collection, getDocs, query, where } from 'firebase/firestore';
import Navbar from "../../Components/Navbar";
import { useRouter } from 'next/navigation'; // Correct import for App Router
import { useSearchParams } from 'next/navigation'; // Correct import for App Router query
import RequireAuth from "@/app/Components/RequireAuth"; // Import RequireAuth component

interface Applicant {
  name: string;
  phone: string;
  email: string;
  certificate: {
    corFileName: string;
    reportCardFileName: string;
  };
  status: string;
}

export default function ScholarshipListing() {
  const router = useRouter(); // Initialize useRouter for navigation
  const searchParams = useSearchParams(); // Use the new hook to access query params

  const [selectedScholarship, setSelectedScholarship] = useState<string>('');
  const [previewFile, setPreviewFile] = useState<string | null>(null);

  const [organizationEmail, setOrganizationEmail] = useState<string>('');
  const [scholarshipTitle, setScholarshipTitle] = useState<string>('');

  const [applicants, setApplicants] = useState<Applicant[]>([]);
  const [scholarships, setScholarships] = useState<any[]>([]);

  // Fetch scholarships from Firebase Firestore
  useEffect(() => {
    const fetchScholarships = async () => {
      const scholarshipsSnapshot = await getDocs(collection(db, 'scholarships'));
      const scholarshipsList = scholarshipsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })); // Include doc.id
      setScholarships(scholarshipsList);
    };

    fetchScholarships();
  }, []);

  // Delay the router-dependent logic
  useEffect(() => {
    // Ensure router.query is available before accessing scholarshipId
    const scholarshipId = searchParams.get('scholarshipId'); // Use searchParams to get query param
    if (scholarshipId) {
      const selected = scholarships.find((s) => s.id === scholarshipId); // Use 'id' to match
      if (selected) {
        setSelectedScholarship(selected.title);
        setOrganizationEmail(selected.companyEmail);
        setScholarshipTitle(selected.title);
      }
    }
  }, [searchParams, scholarships]); // Listen to changes in searchParams and scholarships

  // Fetch scholarship applicants and additional user info from ApprovedUsers
  useEffect(() => {
    const fetchApplicants = async (scholarshipTitle: string) => {
      if (!scholarshipTitle) {
        setApplicants([]); // Clear applicants if no scholarship is selected
        return;
      }

      const scholarshipApplicantsRef = collection(db, 'scholarshipApplicants');
      const applicantsQuery = query(
        scholarshipApplicantsRef,
        where('scholarshipTitle', '==', scholarshipTitle)
      );

      const applicantsSnapshot = await getDocs(applicantsQuery);
      const applicantsList = await Promise.all(applicantsSnapshot.docs.map(async (doc) => {
        const applicantData = doc.data();

        // Fetch user details from ApprovedUsers collection
        const userRef = collection(db, 'ApprovedUsers');
        const userQuery = query(
          userRef,
          where('email', '==', applicantData.email) // Match by email to get user details
        );

        const userSnapshot = await getDocs(userQuery);
        const userData = userSnapshot.docs.length > 0 ? userSnapshot.docs[0].data() : null;

        return {
          name: `${userData?.firstName || ''} ${userData?.middleName || ''} ${userData?.lastName || ''}`.trim(), // Handle potential missing names
          phone: userData?.contact || 'N/A',
          email: userData?.email || 'N/A',
          certificate: {
            corFileName: applicantData.corFileName,
            reportCardFileName: applicantData.reportCardFileName,
          },
          status: applicantData.status || 'Pending',
        };
      }));

      setApplicants(applicantsList);
    };

    fetchApplicants(selectedScholarship);
  }, [selectedScholarship]);

  const handleStatusChange = (index: number, newStatus: string) => {
    const updatedApplicants = [...applicants];
    updatedApplicants[index].status = newStatus;
    setApplicants(updatedApplicants);
  };

  const handleDownload = (fileName: string) => {
    if (fileName) { // Ensure fileName is not empty
      const link = document.createElement('a');
      link.href = fileName;
      link.download = fileName.split('/').pop() || 'file.pdf';
      document.body.appendChild(link); // Append to body for Firefox compatibility
      link.click();
      document.body.removeChild(link); // Clean up
    } else {
      console.warn("No file name provided for download.");
    }
  };

  const handleReset = () => {
    setSelectedScholarship('');
    setOrganizationEmail('');
    setScholarshipTitle('');
    setApplicants([]); // Clear applicants when resetting
  };

  const handleScholarshipChange = (scholarshipTitle: string) => {
    setSelectedScholarship(scholarshipTitle);

    // Update the organization email and title based on selected scholarship
    const selected = scholarships.find((s) => s.title === scholarshipTitle);
    if (selected) {
      setOrganizationEmail(selected.companyEmail);
      setScholarshipTitle(selected.title);
    } else {
      setOrganizationEmail('');
      setScholarshipTitle('');
    }
  };

  const handleBack = () => {
    router.back(); // Use router.back() for navigation in App Router
  };

  // Sorting function
  const [sortConfig, setSortConfig] = useState<{
    key: string;
    direction: string;
  }>({ key: '', direction: '' });

  const sortApplicants = (key: string) => {
    const direction =
      sortConfig.key === key && sortConfig.direction === 'ascending'
        ? 'descending'
        : 'ascending';
    const sortedApplicants = [...applicants].sort((a, b) => {
      // Handle cases where name parts might be missing
      const nameA = a.name.toLowerCase();
      const nameB = b.name.toLowerCase();

      if (key === 'name') {
        return direction === 'ascending'
          ? nameA.localeCompare(nameB)
          : nameB.localeCompare(a.name);
      }
      if (key === 'phone') {
        return direction === 'ascending'
          ? a.phone.localeCompare(b.phone)
          : b.phone.localeCompare(a.phone);
      }
      if (key === 'email') {
        return direction === 'ascending'
          ? a.email.localeCompare(b.email)
          : b.email.localeCompare(a.email);
      }
      if (key === 'status') {
        return direction === 'ascending'
          ? a.status.localeCompare(b.status)
          : b.status.localeCompare(a.status);
      }
      return 0;
    });
    setApplicants(sortedApplicants);
    setSortConfig({ key, direction });
  };

  return (
    <RequireAuth> {/* Wrap the content in RequireAuth to ensure only authenticated users can access this page */}
      <div className="ml-[260px] min-h-screen p-6 bg-[#e7f0fa] overflow-auto">
        <div className="flex items-center mb-4">
          <button
            onClick={handleBack}
            className="text-[#002C84] text-3xl font-bold mr-3"
            title="Go Back"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              width="30"
              height="30"
              strokeWidth="2"
            >
              <path d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <h1 className="text-3xl font-bold text-[#002C84]">Scholarship Listing</h1>
        </div>

        <p className="text-gray-700 mb-6">
          A platform to connect students with scholarship opportunities.
        </p>

        <div className="bg-white rounded-xl shadow-md p-6 w-full overflow-x-auto">
          <div className="flex items-center gap-3 mb-4">
            <label className="font-semibold text-[#002C84] text-sm">Select Scholarship</label>
          </div>

          <div className="flex items-center gap-3 mb-4 w-full">
            <select
              className="bg-[#e6f3ff] text-gray-700 rounded-lg px-4 py-2 w-full"
              value={selectedScholarship}
              onChange={(e) => handleScholarshipChange(e.target.value)}
            >
              <option value="">-- Select Scholarship Offers --</option>
              {scholarships.map((scholarship, index) => (
                <option key={index} value={scholarship.title}>
                  {scholarship.title}
                </option>
              ))}
            </select>
            <button
              onClick={handleReset}
              className="w-10 h-10 rounded-full bg-white shadow flex items-center justify-center"
              title="Reset dropdown"
            >
              <span className="text-[#002C84] text-xl">&#x21bb;</span>
            </button>
          </div>

          {selectedScholarship && (
            <div className="bg-[#f0f8ff] p-4 rounded-md mb-6">
              <h3 className="font-semibold text-[#002C84]">Scholarship Details</h3>
              <p><strong>Organization Email:</strong> {organizationEmail}</p>
              <p><strong>Scholarship Title:</strong> {scholarshipTitle}</p>
            </div>
          )}

          {/* Table for Applicants */}
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[#1167B1] text-white">
                <tr>
                  <th className="text-left px-4 py-2 cursor-pointer" onClick={() => sortApplicants('name')}>Name</th>
                  <th className="text-left px-4 py-2 cursor-pointer" onClick={() => sortApplicants('phone')}>Phone No.</th>
                  <th className="text-center px-4 py-2 cursor-pointer" onClick={() => sortApplicants('email')}>Email</th>
                  <th className="text-center px-4 py-2">File Upload</th>
                  <th className="text-center px-4 py-2">Actions</th>
                  <th className="text-center px-4 py-2 cursor-pointer" onClick={() => sortApplicants('status')}>Status</th>
                </tr>
              </thead>
              <tbody>
                {applicants.length > 0 ? (
                  applicants.map((a, i) => (
                    <tr key={i} className={i % 2 === 0 ? 'bg-white' : 'bg-[#e6f3ff]'}> 
                      <td className="px-4 py-3">{a.name}</td>
                      <td className="px-4 py-3">{a.phone}</td>
                      <td className="px-4 py-3 text-center text-[#1167B1] font-medium">{a.email}</td>
                      <td className="px-4 py-3 text-center">
                        <button
                          onClick={() => setPreviewFile(a.certificate.corFileName)}
                          className="bg-[#1167B1] text-white text-xs px-3 py-1 rounded hover:bg-[#0e5a99]"
                        >
                          View Certificate
                        </button>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <div className="flex flex-col sm:flex-row justify-center gap-2">
                          <button className="bg-[#FCD116] text-black text-xs px-3 py-1 rounded hover:bg-yellow-300">
                            Send via Email
                          </button>
                          <button
                            onClick={() => handleDownload(a.certificate.reportCardFileName)}
                            className="bg-[#1167B1] text-white text-xs px-3 py-1 rounded hover:bg-blue-800"
                          >
                            Download Credentials
                          </button>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <select
                          value={a.status}
                          onChange={(e) => handleStatusChange(i, e.target.value)}
                          className="bg-[#1167B1] text-white rounded-lg px-4 py-1"
                        >
                          <option value="Pending">Pending</option>
                          <option value="Already Submitted">Already Submitted</option>
                          <option value="In Review">In Review</option>
                        </select>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={6} className="text-center px-4 py-3 text-gray-500">
                      No applicants found for the selected scholarship.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {previewFile && (
            <div className="fixed inset-0 bg-blur bg-opacity-40 backdrop-blur-sm flex items-center justify-center z-50">
              <div className="bg-white w-[90%] h-[90%] rounded-lg shadow-lg p-4 relative">
                <button
                  onClick={() => setPreviewFile(null)}
                  className="absolute top-4 right-4 bg-gray-200 hover:bg-gray-300 text-gray-800 w-8 h-8 rounded-full"
                >
                  ×
                </button>
                <iframe
                  src={previewFile}
                  className="w-full h-full rounded border"
                  title="PDF Preview"
                ></iframe>
              </div>
            </div>
          )}

          <Navbar />
        </div>
      </div>
    </RequireAuth>
  );
}
