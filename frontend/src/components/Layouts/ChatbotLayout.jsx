
import { Outlet } from "react-router";
import ChatbotProvider from "../../context/AiChatbot/ChatbotProvider";
import ScholarXChatbot from "../ScholarXChatbot";

const ChatbotLayout = () => {
    return (
        <ChatbotProvider>
            <Outlet />
            <ScholarXChatbot />
        </ChatbotProvider>
    );
};

export default ChatbotLayout;
