import "./globals.css";

export const metadata = {
  title: "TripleWhale Demand Planner",
  description: "Advanced analytics and demand forecasting",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        {children}
      </body>
    </html>
  );
}
