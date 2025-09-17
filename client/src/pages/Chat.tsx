import ChatInterface from "@/components/ChatInterface";

export default function Chat() {
  return (
    <div className="h-full">
      <ChatInterface onSendMessage={(msg) => console.log('Message sent:', msg)} />
    </div>
  );
}