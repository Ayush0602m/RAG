import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { DocumentList } from '@/components/documents/DocumentList';
import { ChatInterface } from '@/components/chat/ChatInterface';
import { Button } from '@/components/ui/button';
import { isAuthenticated, removeToken } from '@/lib/auth';
import { LogOut, GraduationCap, Settings } from 'lucide-react';
import { toast } from 'sonner';

export default function DashboardPage() {
  const navigate = useNavigate();

  useEffect(() => {
    if (!isAuthenticated()) {
      navigate('/login');
    }
  }, [navigate]);

  const handleLogout = () => {
    removeToken();
    toast.success('Logged out successfully');
    navigate('/login');
  };

  return (
    <div className="h-screen flex flex-col bg-background">
      {/* Header */}
      <header className="border-b border-border bg-card">
        <div className="flex items-center justify-between p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-primary/10 rounded-lg">
              <GraduationCap className="h-6 w-6 text-primary" />
            </div>
            <div>
              <h1 className="text-xl font-bold">StudyRAG</h1>
              <p className="text-xs text-muted-foreground">AI Study Assistant</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={() => navigate('/settings')}>
              <Settings className="h-4 w-4 mr-2" />
              Settings
            </Button>
            <Button variant="ghost" size="sm" onClick={handleLogout}>
              <LogOut className="h-4 w-4 mr-2" />
              Logout
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex-1 flex overflow-hidden">
        {/* Document Library Sidebar */}
        <aside className="w-80 border-r border-border bg-card flex-shrink-0">
          <DocumentList />
        </aside>

        {/* Chat Interface */}
        <main className="flex-1">
          <ChatInterface />
        </main>
      </div>
    </div>
  );
}
