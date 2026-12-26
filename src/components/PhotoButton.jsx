// A button that opens the camera (on phones) or the photo picker.
const PhotoButton = ({ camera = false, onPhoto, className, children }) => (
  <label className={`photo-button ${className}`}>
    <input
      type="file"
      accept="image/*"
      capture={camera ? 'environment' : undefined}
      onChange={(e) => {
        const file = e.target.files?.[0];
        e.target.value = '';
        if (file) onPhoto(file);
      }}
    />
    {children}
  </label>
);

export default PhotoButton;
