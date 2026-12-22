"use server";

import { connectToDB } from "../db/mongoose";
import { getServerSession } from "../auth/session";
import {
  PatientProfile,
  DoctorProfile,
  PatientDoctorRelationship,
  ScanRecord,
  Report,
  Appointment,
  Message,
  Notification,
} from "../models";

export async function getDoctorDashboardData() {
  const session = await getServerSession();
  if (!session || session.user.role !== "doctor") {
    return { success: false as const, message: "Doctor authorization required." };
  }

  try {
    await connectToDB();

    const activeRelationships = await PatientDoctorRelationship.find({
      doctorId: session.user.id,
      status: "active",
    })
      .sort({ authorizedAt: -1 })
      .lean();

    const authorizedPatientIds = activeRelationships.map((r) => r.patientId);

    const sharedScanFilter = {
      $or: [
        { sharedWithDoctorIds: session.user.id },
        { uploadedByUserId: session.user.id },
      ],
    };

    const [
      profile,
      sharedScanCount,
      pendingReviewCount,
      completedReviewCount,
      reportCount,
      appointmentCount,
      recentProfiles,
      recentScans,
      classAgg,
    ] = await Promise.all([
      DoctorProfile.findOne({ userId: session.user.id }).lean(),
      ScanRecord.countDocuments(sharedScanFilter),
      ScanRecord.countDocuments({ ...sharedScanFilter, reviewStatus: "pending_review" }),
      ScanRecord.countDocuments({ ...sharedScanFilter, reviewStatus: "reviewed" }),
      Report.countDocuments({ doctorId: session.user.id }),
      Appointment.countDocuments({
        doctorId: session.user.id,
        status: { $in: ["pending", "confirmed"] },
      }),
      authorizedPatientIds.length > 0
        ? PatientProfile.find({ userId: { $in: authorizedPatientIds.slice(0, 5) } }).lean()
        : Promise.resolve([]),
      ScanRecord.find(sharedScanFilter).sort({ createdAt: -1 }).limit(5).lean(),
      ScanRecord.aggregate<{ _id: string; count: number }>([
        { $match: sharedScanFilter },
        { $group: { _id: "$predictedClass", count: { $sum: 1 } } },
      ]),
    ]);

    const docApptDocs = await Appointment.find({ doctorId: session.user.id })
      .sort({ scheduledAt: 1 })
      .select("_id patientId scheduledAt status reason")
      .lean();
    const docApptIds = docApptDocs.map((a) => a._id);
    const [unreadMessagesCount, unreadNotificationsCount] = await Promise.all([
      docApptIds.length > 0
        ? Message.countDocuments({
            appointmentId: { $in: docApptIds },
            senderId: { $ne: session.user.id },
            readAt: null,
          })
        : Promise.resolve(0),
      Notification.countDocuments({ userId: session.user.id, read: false }),
    ]);

    const upcomingDocAppts = docApptDocs
      .filter((a) => a.status === "pending" || a.status === "confirmed")
      .slice(0, 4);
    const apptPatientIds = [...new Set(upcomingDocAppts.map((a) => a.patientId))];
    const apptPatientProfiles =
      apptPatientIds.length > 0
        ? await PatientProfile.find({ userId: { $in: apptPatientIds } }).select("userId fullName").lean()
        : [];
    const apptPatientMap = new Map(apptPatientProfiles.map((p) => [p.userId, p.fullName]));

    const profileMap = new Map(recentProfiles.map((p) => [p.userId, p]));

    const recentAuthorizedPatients = activeRelationships.slice(0, 5).map((rel) => {
      const p = profileMap.get(rel.patientId);
      return {
        userId: rel.patientId,
        fullName: p?.fullName || "Patient Profile",
        age: typeof p?.age === "number" ? p.age : null,
        gender: p?.gender || null,
        authorizedAt: new Date(rel.authorizedAt).toISOString(),
      };
    });

    const classDistribution: Record<string, number> = {
      CNV: 0,
      DME: 0,
      DRUSEN: 0,
      NORMAL: 0,
      "Uncertain Prediction": 0,
    };
    for (const row of classAgg) {
      if (row._id) classDistribution[row._id] = row.count;
    }

    return {
      success: true as const,
      data: {
        doctorName: profile?.fullName || session.user.name,
        email: session.user.email,
        specialization: profile?.specialization || "",
        qualifications: profile?.qualifications || "",
        experienceYears: typeof profile?.experienceYears === "number" ? profile.experienceYears : 0,
        hospitalOrClinic: profile?.hospitalOrClinic || "",
        consultationAvailability: profile?.consultationAvailability || "",
        verificationStatus: profile?.verificationStatus || "unverified",
        counts: {
          authorizedPatients: activeRelationships.length,
          scans: sharedScanCount,
          pendingReviews: pendingReviewCount,
          completedReviews: completedReviewCount,
          reports: reportCount,
          appointments: appointmentCount,
          unreadMessages: unreadMessagesCount,
          unreadNotifications: unreadNotificationsCount,
        },
        upcomingAppointments: upcomingDocAppts.map((a) => ({
          id: String(a._id),
          patientName: apptPatientMap.get(a.patientId) || "EyeDoc Patient",
          scheduledAt: new Date(a.scheduledAt).toISOString(),
          status: a.status,
          reason: a.reason,
        })),
        recentAuthorizedPatients,
        recentScans: recentScans.map((s) => ({
          id: String(s._id),
          fileName: s.fileName,
          predictedClass: s.predictedClass,
          confidence: s.confidence,
          reviewStatus: s.reviewStatus,
          createdAt: s.createdAt ? new Date(s.createdAt).toISOString() : new Date().toISOString(),
        })),
        classDistribution,
      },
    };
  } catch (error) {
    console.error("Failed to load doctor dashboard data:", error);
    return { success: false as const, message: "Could not load dashboard metrics from MongoDB." };
  }
}

export async function getPatientDashboardData() {
  const session = await getServerSession();
  if (!session || session.user.role !== "patient") {
    return { success: false as const, message: "Patient authorization required." };
  }

  try {
    await connectToDB();

    const [
      profile,
      activeRelationships,
      scanCount,
      reviewedScanCount,
      reportCount,
      appointmentCount,
      recentScans,
    ] = await Promise.all([
      PatientProfile.findOne({ userId: session.user.id }).lean(),
      PatientDoctorRelationship.find({
        patientId: session.user.id,
        status: "active",
      })
        .sort({ authorizedAt: -1 })
        .lean(),
      ScanRecord.countDocuments({ patientId: session.user.id }),
      ScanRecord.countDocuments({ patientId: session.user.id, reviewStatus: "reviewed" }),
      Report.countDocuments({ patientId: session.user.id }),
      Appointment.countDocuments({ patientId: session.user.id }),
      ScanRecord.find({ patientId: session.user.id }).sort({ createdAt: -1 }).limit(5).lean(),
    ]);

    const doctorIds = activeRelationships.map((r) => r.doctorId);
    const [doctorDocs, patApptDocs, unreadNotificationsCount] = await Promise.all([
      doctorIds.length > 0
        ? DoctorProfile.find({ userId: { $in: doctorIds } })
            .select("userId fullName specialization hospitalOrClinic verificationStatus")
            .lean()
        : Promise.resolve([]),
      Appointment.find({ patientId: session.user.id })
        .sort({ scheduledAt: 1 })
        .select("_id doctorId scheduledAt status reason")
        .lean(),
      Notification.countDocuments({ userId: session.user.id, read: false }),
    ]);

    const patApptIds = patApptDocs.map((a) => a._id);
    const unreadMessagesCount =
      patApptIds.length > 0
        ? await Message.countDocuments({
            appointmentId: { $in: patApptIds },
            senderId: { $ne: session.user.id },
            readAt: null,
          })
        : 0;

    const upcomingPatAppts = patApptDocs
      .filter((a) => a.status === "pending" || a.status === "confirmed")
      .slice(0, 4);
    const apptDoctorIds = [...new Set(upcomingPatAppts.map((a) => a.doctorId))];
    const apptDoctorProfiles =
      apptDoctorIds.length > 0
        ? await DoctorProfile.find({ userId: { $in: apptDoctorIds } })
            .select("userId fullName specialization")
            .lean()
        : [];
    const apptDoctorMap = new Map(apptDoctorProfiles.map((d) => [d.userId, d]));

    const authorizedDoctors = doctorDocs.map((d) => ({
      userId: d.userId,
      fullName: d.fullName,
      specialization: d.specialization,
      hospitalOrClinic: d.hospitalOrClinic,
      verificationStatus: d.verificationStatus || "unverified",
    }));

    return {
      success: true as const,
      data: {
        fullName: profile?.fullName || session.user.name,
        email: session.user.email,
        age: typeof profile?.age === "number" ? profile.age : null,
        gender: profile?.gender || null,
        phone: profile?.phone || "",
        profileComplete: Boolean(profile?.age || profile?.phone || profile?.address),
        counts: {
          authorizedDoctors: authorizedDoctors.length,
          scans: scanCount,
          reviewedScans: reviewedScanCount,
          reports: reportCount,
          appointments: appointmentCount,
          unreadMessages: unreadMessagesCount,
          unreadNotifications: unreadNotificationsCount,
        },
        upcomingAppointments: upcomingPatAppts.map((a) => {
          const doc = apptDoctorMap.get(a.doctorId);
          return {
            id: String(a._id),
            doctorName: doc?.fullName || "EyeDoc Doctor",
            specialization: doc?.specialization || "",
            scheduledAt: new Date(a.scheduledAt).toISOString(),
            status: a.status,
            reason: a.reason,
          };
        }),
        authorizedDoctors,
        recentScans: recentScans.map((s) => ({
          id: String(s._id),
          fileName: s.fileName,
          predictedClass: s.predictedClass,
          confidence: s.confidence,
          reviewStatus: s.reviewStatus,
          createdAt: s.createdAt ? new Date(s.createdAt).toISOString() : new Date().toISOString(),
        })),
      },
    };
  } catch (error) {
    console.error("Failed to load patient dashboard data:", error);
    return { success: false as const, message: "Could not load patient portal data from MongoDB." };
  }
}
