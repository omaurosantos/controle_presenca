import AttendanceForm from "./AttendanceForm";

type SearchParams =
  | Promise<Record<string, string | string[] | undefined>>
  | Record<string, string | string[] | undefined>;

function getToken(searchParams: Record<string, string | string[] | undefined>) {
  const token = searchParams.token;
  return Array.isArray(token) ? token[0] ?? "" : token ?? "";
}

export default async function PresencaPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const resolvedSearchParams = await searchParams;

  return <AttendanceForm initialToken={getToken(resolvedSearchParams)} />;
}
