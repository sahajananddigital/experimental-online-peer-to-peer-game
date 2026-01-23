/** @type {import('tailwindcss').Config} */
export default {
    content: [
        "./index.html",
        "./src/**/*.{js,ts,jsx,tsx}",
    ],
    theme: {
        extend: {
            colors: {
                neonBlue: '#00f3ff',
                neonPink: '#ff0055',
                bgDark: '#050510'
            },
            fontFamily: {
                mono: ['Courier New', 'monospace']
            }
        },
    },
    plugins: [],
}
