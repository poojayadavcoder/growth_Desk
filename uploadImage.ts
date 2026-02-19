// uploadImage.ts
import { storage } from "./firebase";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";

export const uploadImage = async (
  file: File,
  folderName: string = "images"
): Promise<string> => {
  if (!file) {
    throw new Error("No file provided");
  }

  // safer filename (avoid overwrite)
  const fileRef = ref(
    storage,
    `${folderName}/${Date.now()}-${file.name}`
  );

  // upload file
  await uploadBytes(fileRef, file);

  // get public url
  const downloadURL = await getDownloadURL(fileRef);

  return downloadURL;
};
