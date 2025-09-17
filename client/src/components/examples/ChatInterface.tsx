import ChatInterface from '../ChatInterface';

export default function ChatInterfaceExample() {
  return (
    <div className="max-w-4xl mx-auto p-6">
      <ChatInterface onSendMessage={(msg) => console.log('Message sent:', msg)} />
    </div>
  );
}