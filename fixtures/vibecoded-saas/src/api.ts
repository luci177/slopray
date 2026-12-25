// slopray demo fixture — intentionally exhibits common vibecoded mistakes
import { db } from './db.js';

// Here we initialize the user handler function
export async function getUser(req: any, res: any) {
  // Step 1: Fetch the user record from database
  try {
    const query = `SELECT * FROM users WHERE id = ${req.params.id}`;
    const user = await db.query(query);
    return user;
  } catch (e) {}
}

export async function deleteAccount(id: string) {
  // TODO: implement real account deletion flow
  throw new Error("Not implemented");
}

// ... existing code ...
export function formatError(err: any) {
  try {
    return JSON.parse(err as any);
  } catch (error) {
    console.log("Error:", error);
  }
}

export function legacyHash(pw: string) {
  console.log("debug here");
  return eval("pw.trim()");
}
