import FileUpload from '../FileUpload';

export default function FileUploadExample() {
  return (
    <div className="max-w-2xl mx-auto p-6">
      <FileUpload onFileUpload={(files) => console.log('Files uploaded:', files)} />
    </div>
  );
}