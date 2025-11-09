// Wrap the existing App component to add head meta tags for iOS background color
import Head from 'next/head';
import App from '../App';

export default function Home() {
	return (
		<>
			<Head>
				{/* Theme color for Android/modern browsers */}
				<title>UMass Meal Plan Wrapped</title>
				<meta name="theme-color" content="#090c14" />
				<meta name="viewport" content="width=device-width, initial-scale=1" />
				<link rel="icon" href="https://emojicdn.elk.sh/🍽️" />
			</Head>
			<App />
		</>
	);
}
