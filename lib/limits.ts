// Input limits shared by the Server Actions (which enforce them) and the forms
// (which use them as maxLength). A "use server" file can only export async
// functions, so the numbers live here.

// The database has no length limit on collection names; this keeps the
// sidebar readable.
export const MAX_COLLECTION_NAME_LENGTH = 100;
