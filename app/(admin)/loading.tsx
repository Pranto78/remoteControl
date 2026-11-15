import Loader from "@/components/Loader";

// Shown while a page's first load is on its way (sidebar and top bar stay visible).
export default function Loading() {
  return <Loader label="Loading page" />;
}
