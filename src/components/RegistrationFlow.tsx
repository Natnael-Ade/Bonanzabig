import { useState } from 'react';
import { supabase } from '../App';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { Gem, UserPlus, Key, LogIn } from 'lucide-react';
import { useToast } from '../hooks/use-toast';
import LoadingAnimation from './LoadingAnimation';

interface RegistrationFlowProps {
  onLoginSuccess: () => void;
}

export default function RegistrationFlow({ onLoginSuccess }: RegistrationFlowProps) {
  const [step, setStep] = useState<'register' | 'invitation' | 'login'>('register');
  const [pendingUserData, setPendingUserData] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const handleRegistration = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);

    const formData = new FormData(e.currentTarget);
    const fullName = formData.get('fullName') as string;
    const username = formData.get('username') as string;
    const phone = formData.get('phone') as string;
    const password = formData.get('password') as string;
    const transactionPassword = formData.get('transactionPassword') as string;

    try {
      // Check if phone number already exists
      const { data: existingUsers } = await supabase
        .from('profiles')
        .select('phone')
        .eq('phone', phone);

      if (existingUsers && existingUsers.length > 0) {
        toast({
          title: 'Error',
          description: 'This phone number is already registered. Please login instead.',
          variant: 'destructive'
        });
        setLoading(false);
        return;
      }

      // Generate email from phone number
      const generatedEmail = `${phone.replace(/\D/g, '')}@bonanza.com`;

      setPendingUserData({ fullName, username, phone, password, transactionPassword, generatedEmail });
      setStep('invitation');
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  const handleInvitationCode = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);

    const formData = new FormData(e.currentTarget);
    const invitationCode = formData.get('invitationCode') as string;

    try {
      const { data: codeData, error: codeError } = await supabase
        .from('invitation_codes')
        .select('*')
        .eq('code', invitationCode.toUpperCase())
        .eq('is_active', true)
        .single();

      if (codeError || !codeData) {
        toast({
          title: 'Invalid Code',
          description: 'Invalid invitation code. Please contact the administrator.',
          variant: 'destructive'
        });
        setLoading(false);
        return;
      }

      if (codeData.expires_at && new Date(codeData.expires_at) < new Date()) {
        toast({
          title: 'Expired Code',
          description: 'This invitation code has expired.',
          variant: 'destructive'
        });
        setLoading(false);
        return;
      }

      if (codeData.max_uses && codeData.used_count >= codeData.max_uses) {
        toast({
          title: 'Code Limit Reached',
          description: 'This invitation code has reached maximum uses.',
          variant: 'destructive'
        });
        setLoading(false);
        return;
      }

      if (pendingUserData) {
        const { data, error } = await supabase.auth.signUp({
          email: pendingUserData.generatedEmail,
          password: pendingUserData.password,
          options: {
            data: {
              username: pendingUserData.username,
              full_name: pendingUserData.fullName,
              phone: pendingUserData.phone
            }
          }
        });

        if (error) throw error;

        await supabase
          .from('invitation_codes')
          .update({ 
            used_count: codeData.used_count + 1,
            last_used_at: new Date().toISOString()
          })
          .eq('id', codeData.id);

        if (data.user) {
          await supabase
            .from('profiles')
            .update({ 
              invitation_code_used: invitationCode.toUpperCase(),
              username: pendingUserData.username,
              full_name: pendingUserData.fullName,
              phone: pendingUserData.phone,
              transaction_password: pendingUserData.transactionPassword,
              email: pendingUserData.generatedEmail
            })
            .eq('id', data.user.id);
        }

        toast({
          title: 'Success',
          description: 'Account created successfully! You can now login.'
        });

        setTimeout(() => {
          setStep('login');
        }, 1500);
      }
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);

    const formData = new FormData(e.currentTarget);
    const phone = formData.get('phone') as string;
    const password = formData.get('password') as string;

    try {
      // Look up user by phone number to get their generated email
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('email, phone')
        .eq('phone', phone)
        .single();

      if (profileError || !profile) {
        toast({
          title: 'Login Failed',
          description: 'Invalid phone number or password.',
          variant: 'destructive'
        });
        setLoading(false);
        return;
      }

      // Login with the generated email
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: profile.email,
        password
      });

      if (signInError) throw signInError;

      toast({
        title: 'Success',
        description: 'Logged in successfully!'
      });

      onLoginSuccess();
    } catch (error: any) {
      toast({
        title: 'Login Failed',
        description: error.message,
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  // Show loading animation when processing
  if (loading) {
    return <LoadingAnimation />;
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-green-500/20 backdrop-blur-lg rounded-3xl shadow-2xl p-8 border border-white/30">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-20 h-20 bg-white/20 rounded-2xl mb-4">
            <Gem className="w-10 h-10 text-white" />
          </div>
          <h1 className="text-4xl font-bold text-white mb-2">Bonanza</h1>
          <p className="text-white/90 text-lg">Client Portal</p>
        </div>

        <Card className="bg-green-500/10 backdrop-blur-lg border-white/20 rounded-2xl">
          <CardHeader className="pb-4">
            <CardTitle className="text-white text-xl">Welcome</CardTitle>
            <CardDescription className="text-white/80">
              {step === 'register' && 'Create a new account or login'}
              {step === 'invitation' && 'Enter your invitation code'}
              {step === 'login' && 'Login to your account'}
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-4">
            {step === 'register' && (
              <Tabs defaultValue="register" className="w-full">
                <TabsList className="grid w-full grid-cols-2 mb-6 rounded-xl bg-white/10 p-1">
                  <TabsTrigger value="register" className="rounded-lg data-[state=active]:bg-white/20">Register</TabsTrigger>
                  <TabsTrigger value="login" className="rounded-lg data-[state=active]:bg-white/20">Login</TabsTrigger>
                </TabsList>
                
                <TabsContent value="register">
                  <form onSubmit={handleRegistration} className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="fullName" className="text-white">Full Name</Label>
                      <Input 
                        id="fullName" 
                        name="fullName" 
                        required 
                        className="bg-white/10 border-white/20 text-white placeholder:text-white/50 rounded-xl h-12" 
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="username" className="text-white">Username</Label>
                      <Input 
                        id="username" 
                        name="username" 
                        required 
                        className="bg-white/10 border-white/20 text-white placeholder:text-white/50 rounded-xl h-12" 
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="phone" className="text-white">Phone Number</Label>
                      <Input 
                        id="phone" 
                        name="phone" 
                        type="tel" 
                        required 
                        placeholder="+1234567890" 
                        className="bg-white/10 border-white/20 text-white placeholder:text-white/50 rounded-xl h-12" 
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="password" className="text-white">Password</Label>
                      <Input 
                        id="password" 
                        name="password" 
                        type="password" 
                        required 
                        className="bg-white/10 border-white/20 text-white placeholder:text-white/50 rounded-xl h-12" 
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="transactionPassword" className="text-white">Transaction Password</Label>
                      <Input 
                        id="transactionPassword" 
                        name="transactionPassword" 
                        type="password" 
                        required 
                        className="bg-white/10 border-white/20 text-white placeholder:text-white/50 rounded-xl h-12" 
                      />
                    </div>
                    <Button 
                      type="submit" 
                      disabled={loading}
                      className="w-full bg-white/20 hover:bg-white/30 text-white border border-white/30 rounded-xl h-12 text-lg font-semibold"
                    >
                      <UserPlus className="w-5 h-5 mr-2" />
                      {loading ? 'Processing...' : 'Register'}
                    </Button>
                  </form>
                </TabsContent>
                
                <TabsContent value="login">
                  <form onSubmit={handleLogin} className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="loginPhone" className="text-white">Phone Number</Label>
                      <Input 
                        id="loginPhone" 
                        name="phone" 
                        type="tel" 
                        required 
                        placeholder="+1234567890" 
                        className="bg-white/10 border-white/20 text-white placeholder:text-white/50 rounded-xl h-12" 
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="loginPassword" className="text-white">Password</Label>
                      <Input 
                        id="loginPassword" 
                        name="password" 
                        type="password" 
                        required 
                        className="bg-white/10 border-white/20 text-white placeholder:text-white/50 rounded-xl h-12" 
                      />
                    </div>
                    <Button 
                      type="submit" 
                      disabled={loading}
                      className="w-full bg-white/20 hover:bg-white/30 text-white border border-white/30 rounded-xl h-12 text-lg font-semibold"
                    >
                      <LogIn className="w-5 h-5 mr-2" />
                      {loading ? 'Logging in...' : 'Login'}
                    </Button>
                  </form>
                </TabsContent>
              </Tabs>
            )}
            
            {step === 'invitation' && (
              <div className="space-y-6">
                <div className="text-center text-white/80">
                  <p className="text-lg">Please enter your invitation code to complete registration</p>
                </div>
                <form onSubmit={handleInvitationCode} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="invitationCode" className="text-white">Invitation Code</Label>
                    <Input 
                      id="invitationCode" 
                      name="invitationCode" 
                      required 
                      placeholder="Enter your code" 
                      className="bg-white/10 border-white/20 text-white placeholder:text-white/50 rounded-xl h-12 text-center text-lg font-semibold" 
                    />
                  </div>
                  <Button 
                    type="submit" 
                    disabled={loading}
                    className="w-full bg-white/20 hover:bg-white/30 text-white border border-white/30 rounded-xl h-12 text-lg font-semibold"
                  >
                    <Key className="w-5 h-5 mr-2" />
                    {loading ? 'Verifying...' : 'Verify Code'}
                  </Button>
                  <Button 
                    type="button" 
                    onClick={() => setStep('register')}
                    disabled={loading}
                    variant="outline"
                    className="w-full bg-transparent hover:bg-white/10 text-white border-white/30 rounded-xl h-12"
                  >
                    Back to Registration
                  </Button>
                </form>
              </div>
            )}
            
            {step === 'login' && (
              <form onSubmit={handleLogin} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="loginPhone" className="text-white">Phone Number</Label>
                  <Input 
                    id="loginPhone" 
                    name="phone" 
                    type="tel" 
                    required 
                    placeholder="+1234567890" 
                    className="bg-white/10 border-white/20 text-white placeholder:text-white/50 rounded-xl h-12" 
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="loginPassword" className="text-white">Password</Label>
                  <Input 
                    id="loginPassword" 
                    name="password" 
                    type="password" 
                    required 
                    className="bg-white/10 border-white/20 text-white placeholder:text-white/50 rounded-xl h-12" 
                  />
                </div>
                <Button 
                  type="submit" 
                  disabled={loading}
                  className="w-full bg-white/20 hover:bg-white/30 text-white border border-white/30 rounded-xl h-12 text-lg font-semibold"
                >
                  <LogIn className="w-5 h-5 mr-2" />
                  {loading ? 'Logging in...' : 'Login'}
                </Button>
                <Button 
                  type="button" 
                  onClick={() => setStep('register')}
                  disabled={loading}
                  variant="outline"
                  className="w-full bg-transparent hover:bg-white/10 text-white border-white/30 rounded-xl h-12"
                >
                  Back to Registration
                </Button>
              </form>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}