export default function EmptyState({ title, message }: { title: string; message: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-gray-500">
      <p className="text-lg font-medium">{title}</p>
      <p className="text-sm">{message}</p>
    </div>
  );
}
