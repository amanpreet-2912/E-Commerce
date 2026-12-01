import { Link } from "react-router";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center px-4 py-24 text-center">
      <p className="font-display text-[9rem] font-extrabold leading-none text-brand">404</p>
      <h1 className="mt-4 text-3xl font-extrabold">This aisle is empty</h1>
      <p className="mt-3 text-muted-foreground">
        The page you're looking for doesn't exist or has moved.
      </p>
      <div className="mt-8 flex gap-3">
        <Button variant="brand" size="lg" asChild>
          <Link to="/">Back to home</Link>
        </Button>
        <Button variant="outline" size="lg" asChild>
          <Link to="/products">Browse products</Link>
        </Button>
      </div>
    </div>
  );
}
