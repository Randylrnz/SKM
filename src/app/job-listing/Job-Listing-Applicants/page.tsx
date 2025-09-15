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

export default function JobListing() {
  const router = useRouter(); // Initialize useRouter for navigation
  const searchParams = useSearchParams(); // Use the new hook to access query params

  const [selectedJob, setSelectedJob] = useState<string>('');
  const [previewFile, setPreviewFile] = useState<string | null>(null);

  const [employerEmail, setEmployerEmail] = useState<string>('');
  const [jobTitle, setJobTitle] = useState<string>('');

  const [applicants, setApplicants] = useState<Applicant[]>([]);
  const [jobListings, setJobListings] = useState<any[]>([]);

  // Fetch job listings from Firebase Firestore
  useEffect(() => {
    const fetchJobListings = async () => {
      const jobListingsSnapshot = await getDocs(collection(db, 'jobListings'));
      const jobListingsList = jobListingsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })); // Include doc.id
      setJobListings(jobListingsList);
    };

    fetchJobListings();
  }, []);

  // Delay the router-dependent logic
  useEffect(() => {
    // Ensure router.query is available before accessing jobId
    const jobId = searchParams.get('jobId'); // Use searchParams to get query param
    if (jobId) {
      const selected = jobListings.find((j) => j.id === jobId); // Use 'id' to match
      if (selected) {
        setSelectedJob(selected.title);
        setEmployerEmail(selected.companyEmail);
        setJobTitle(selected.title);
      }
    }
  }, [searchParams, jobListings]); // Listen to changes in searchParams and jobListings

  // Fetch job applicants and additional user info from ApprovedUsers
  useEffect(() => {
    const fetchApplicants = async (jobTitle: string) => {
      if (!jobTitle) {
        setApplicants([]); // Clear applicants if no job is selected
        return;
      }

      const jobApplicantsRef = collection(db, 'jobApplicants');
      const applicantsQuery = query(
        jobApplicantsRef,
        where('jobTitle', '==', jobTitle)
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

    fetchApplicants(selectedJob);
  }, [selectedJob]);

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
    setSelectedJob('');
    setEmployerEmail('');
    setJobTitle('');
    setApplicants([]); // Clear applicants when resetting
  };

  const handleJobChange = (jobTitle: string) => {
    setSelectedJob(jobTitle);

    // Update the employer email and title based on selected job
    const selected = jobListings.find((j) => j.title === jobTitle);
    if (selected) {
      setEmployerEmail(selected.companyEmail);
      setJobTitle(selected.title);
    } else {
      setEmployerEmail('');
      setJobTitle('');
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
          <h1 className="text-3xl font-bold text-[#002C84]">Job Listing</h1>
        </div>

        <p className="text-gray-700 mb-6">
          A platform to connect job seekers with available opportunities.
        </p>

        <div className="bg-white rounded-xl shadow-md p-6 w-full overflow-x-auto">
          <div className="flex items-center gap-3 mb-4">
            <label className="font-semibold text-[#002C84] text-sm">Select Job</label>
          </div>

          <div className="flex items-center gap-3 mb-4 w-full">
            <select
              className="bg-[#e6f3ff] text-gray-700 rounded-lg px-4 py-2 w-full"
              value={selectedJob}
              onChange={(e) => handleJobChange(e.target.value)}
            >
              <option value="">-- Select Job Offers --</option>
              {jobListings.map((job, index) => (
                <option key={index} value={job.title}>
                  {job.title}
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

          {selectedJob && (
            <div className="bg-[#f0f8ff] p-4 rounded-md mb-6">
              <h3 className="font-semibold text-[#002C84]">Job Details</h3>
              <p><strong>Employer Email:</strong> {employerEmail}</p>
              <p><strong>Job Title:</strong> {jobTitle}</p>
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
                      No applicants found for the selected job.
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
