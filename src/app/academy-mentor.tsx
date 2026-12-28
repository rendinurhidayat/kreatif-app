import { Redirect } from 'expo-router';
// Legacy deep link; the canonical Academy route authorizes by the server role.
export default function AcademyMentor(){return <Redirect href="/academy-live"/>;}
