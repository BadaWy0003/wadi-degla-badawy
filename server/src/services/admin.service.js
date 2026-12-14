const { Timestamp } = require('firebase-admin/firestore');
const hashPassword = require('../utils/password-hasher');
const { col } = require('../start/data-area');

// the shared Firestore client (it used to make its own @google-cloud/firestore client)
const { db: firestore } = require('../start/firebase');
const adminsCollection = firestore.collection(col('admins'));
const customersCollection = firestore.collection(col('customers'));

const AdminService = {};

// Create Admin
AdminService.createAdmin = async (adminData) => {
  const { username, email, password, role } = adminData;

  // Check if email already exists in admins or customers collection
  const adminSnapshot = await adminsCollection.where('email', '==', email).get();
  const customerSnapshot = await customersCollection.where('email', '==', email).get();

  if (!adminSnapshot.empty || !customerSnapshot.empty) {
    throw new Error('Email already exists');
  }

  const hashedPassword = await hashPassword(password);

  const newAdmin = {
    username,
    email,
    password: hashedPassword,
    role,
    createdAt: Timestamp.now(),
  };

  const docRef = await adminsCollection.add(newAdmin);
  newAdmin.id = docRef.id;

  // Remove password before returning
  delete newAdmin.password;

  return { newAdmin };
};

// Delete Admin
AdminService.deleteAdmin = async (adminId, userId) => {
  const adminDoc = await adminsCollection.doc(adminId).get();

  if (!adminDoc.exists) {
    throw new Error("User doesn't exist");
  }

  const adminData = adminDoc.data();

  if (adminId === userId) {
    throw new Error("You can't delete yourself");
  }

  await adminsCollection.doc(adminId).delete();
  await require('./mfa.service').reset(adminId); // its second login step too

  const { password, ...safe } = adminData; // never send the hash
  return { message: 'Admin deleted successfully', deletedAdmin: safe };
};

// Get Admin By ID (Excluding Password)
AdminService.getAdminByIdAndExcludePassword = async (adminId) => {
  const adminDoc = await adminsCollection.doc(adminId).get();

  if (!adminDoc.exists) {
    throw new Error('Admin not found');
  }

  const adminData = adminDoc.data();
  delete adminData.password; // Exclude password

  return { id: adminDoc.id, ...adminData };
};

// Get Admin By ID
AdminService.getAdminById = async (adminId) => {
  const adminDoc = await adminsCollection.doc(adminId).get();

  if (!adminDoc.exists) {
    throw new Error('Admin not found');
  }

  const { password, ...adminData } = adminDoc.data(); // Exclude the password field
  return { id: adminDoc.id, ...adminData };
};

// Fetch All Admins
AdminService.fetchAllAdmin = async () => {
  const snapshot = await adminsCollection.get();

  if (snapshot.empty) {
    return [];
  }

  const withMfa = await require('./mfa.service').enabledIds();
  return snapshot.docs.map((doc) => {
    const { password, ...adminData } = doc.data(); // Exclude the password field
    return { id: doc.id, ...adminData, mfa: withMfa.has(doc.id) }; // mfa: second login step set up
  });
};


// Owner: the user sets up the second login step again at the next login (lost phone).
AdminService.resetMfa = async (adminId) => {
  const adminDoc = await adminsCollection.doc(adminId).get();
  if (!adminDoc.exists) throw new Error("User doesn't exist");
  await require('./mfa.service').reset(adminId);
  return { message: 'Second login step reset' };
};

// Update Admin
AdminService.currentAdminUpdate = async (adminId, newAdmin) => {
  const adminDoc = await adminsCollection.doc(adminId).get();

  if (!adminDoc.exists) {
    throw new Error("User doesn't exist");
  }

  // Only the username can be changed here; the rest of the document is left as it is.
  const changes = { username: newAdmin.username, updatedAt: Timestamp.now() };
  await adminsCollection.doc(adminId).update(changes);

  const { password, ...adminData } = { ...adminDoc.data(), ...changes }; // never send the hash
  return { id: adminId, ...adminData };
};

module.exports = AdminService;
