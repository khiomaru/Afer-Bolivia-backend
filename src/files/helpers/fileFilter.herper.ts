export const fileFilter = (
  req: Express.Request,
  file: Express.Multer.File,
  callback: (error: Error | null, acceptFile: boolean) => void,
) => {
  if (!file) return callback(new Error('file is empty'), false);
  const fileExtension = file.mimetype.split('/')[1];
  const validExtensions = ['jpg', 'jpeg', 'png', 'webp'];
  if (validExtensions.includes(fileExtension)) {
    return callback(null, true);
  }
  callback(
    new Error(
      `Invalid file type. Valid extensions are: ${validExtensions.join(', ')}`,
    ),
    false,
  );
};
