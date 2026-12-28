import { Redirect } from 'expo-router';
// This route never exposes the demo in an authenticated live build.
export default function AcademyPreviewRoute(){return <Redirect href="/"/>;}
