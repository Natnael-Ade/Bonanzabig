import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';

export default function CustomerServicePage() {
  const handleTelegramClick = () => {
    window.open('https://t.me/Mimi12777', '_blank');
  };

  return (
    <div className="space-y-6">
      <div className="text-center text-white mb-6">
        <h1 className="text-3xl font-bold mb-2">Customer Service</h1>
        <p className="text-white/80">Get in touch with our support team</p>
      </div>

      <Card className="bg-green-500/10 backdrop-blur-lg border-white/20 rounded-2xl">
        <CardHeader>
          <CardTitle className="text-white">Contact Support</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col items-center justify-center p-8">
          <p className="text-white/80 mb-6 text-center">
            Click the Telegram icon below to connect with our support team
          </p>
          <button 
            onClick={handleTelegramClick}
            className="bg-blue-500 hover:bg-blue-600 text-white rounded-full p-4 transition-all duration-300 transform hover:scale-110"
            aria-label="Contact us on Telegram"
          >
            <i className="fa-brands fa-telegram text-4xl"></i>
          </button>
          <p className="text-white/80 mt-4 text-center">
            @Mimi12777
          </p>
        </CardContent>
      </Card>

      <Card className="bg-green-500/10 backdrop-blur-lg border-white/20 rounded-2xl">
        <CardHeader>
          <CardTitle className="text-white">Support Hours</CardTitle>
        </CardHeader>
        <CardContent className="text-white/80">
          <p>Support Hours: We are available 24/7. You can contact us anytime.</p>
        </CardContent>
      </Card>
    </div>
  );
}