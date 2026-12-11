import {
  Timestamp,
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  type DocumentData,
} from 'firebase/firestore';
import { NotFoundError, type UserProfile } from '@stagepass/shared';
import { db } from '../../config/firebase.ts';
import { OperationType, handleFirestoreError } from '../../config/firestoreErrors.ts';
import type { IUserRepository } from '../interfaces/IUserRepository.ts';

function toDate(value: unknown): Date {
  if (value instanceof Timestamp) {
    return value.toDate();
  }
  return new Date();
}

function mapUserDoc(data: DocumentData): UserProfile {
  return {
    uid: String(data.uid),
    email: String(data.email),
    displayName: String(data.displayName),
    role: data.role === 'admin' ? 'admin' : 'user',
    createdAt: toDate(data.createdAt),
    updatedAt: toDate(data.updatedAt),
  };
}

export class FirestoreUserRepository implements IUserRepository {
  async getById(uid: string): Promise<UserProfile | null> {
    const path = `users/${uid}`;
    try {
      const snap = await getDoc(doc(db, 'users', uid));
      return snap.exists() ? mapUserDoc(snap.data()) : null;
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, path);
    }
  }

  async ensureUserProfile(uid: string, email: string, displayName: string): Promise<UserProfile> {
    const path = `users/${uid}`;
    const userRef = doc(db, 'users', uid);
    try {
      const snap = await getDoc(userRef);
      if (snap.exists()) {
        return mapUserDoc(snap.data());
      }

      const cleanEmail = email.trim().toLowerCase();
      const cleanName = (displayName.trim() || cleanEmail || 'Attendee').slice(0, 100);

      await setDoc(userRef, {
        uid,
        email: cleanEmail,
        displayName: cleanName,
        role: 'user',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      const created = await getDoc(userRef);
      if (created.exists()) {
        return mapUserDoc(created.data());
      }

      const now = new Date();
      return {
        uid,
        email: cleanEmail,
        displayName: cleanName,
        role: 'user',
        createdAt: now,
        updatedAt: now,
      };
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  }

  async isAdmin(uid: string): Promise<boolean> {
    const path = `admins/${uid}`;
    try {
      const snap = await getDoc(doc(db, 'admins', uid));
      return snap.exists();
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, path);
    }
  }

  async grantAdmin(granterUid: string, targetUid: string): Promise<void> {
    const targetUserRef = doc(db, 'users', targetUid);
    const targetAdminRef = doc(db, 'admins', targetUid);
    try {
      await runTransaction(db, async (tx) => {
        const userSnap = await tx.get(targetUserRef);
        if (!userSnap.exists()) {
          throw new NotFoundError('Target user profile was not found.');
        }
        const userData = userSnap.data();
        tx.set(targetAdminRef, {
          uid: targetUid,
          email: String(userData.email),
          grantedBy: granterUid,
          grantedAt: serverTimestamp(),
        });
        tx.update(targetUserRef, {
          role: 'admin',
          updatedAt: serverTimestamp(),
        });
      });
    } catch (error) {
      if (error instanceof NotFoundError) {
        throw error;
      }
      handleFirestoreError(error, OperationType.WRITE, `admins/${targetUid}`);
    }
  }

  async listUsers(limitCount = 50): Promise<UserProfile[]> {
    const path = 'users';
    try {
      const q = query(collection(db, 'users'), limit(limitCount));
      const snap = await getDocs(q);
      return snap.docs.map((d) => mapUserDoc(d.data()));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  }
}
