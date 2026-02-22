import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
import { getStorageStats } from '@/app/app/actions';
import { formatRelativeTime } from '@/lib/utils';

export default async function DashboardPage() {
  const user = await getSession();
  if (!user) redirect('/login');

  const stats = await getStorageStats();
  const totalItems = stats.totalFiles + stats.totalFolders;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Dashboard</h1>
        <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">Welcome back, {user.name || user.email}</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: 'Total Files', value: stats.totalFiles },
          { label: 'Total Folders', value: stats.totalFolders },
          { label: 'Storage Used', value: `${(stats.totalSize / (1024 * 1024)).toFixed(1)} MB` },
          { label: 'Bookmarks', value: stats.bookmarks },
        ].map((stat) => (
          <div key={stat.label} className="rounded-lg border border-gray-200 bg-white p-6 dark:border-gray-700 dark:bg-gray-800">
            <p className="text-sm text-gray-600 dark:text-gray-400">{stat.label}</p>
            <p className="mt-2 text-3xl font-bold text-gray-900 dark:text-white">{stat.value}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 rounded-lg border border-gray-200 bg-white p-6 dark:border-gray-700 dark:bg-gray-800">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Recent Files</h2>
          {stats.recentFiles.length === 0 ? (
            <p className="mt-4 text-sm text-gray-500">No recent files yet.</p>
          ) : (
            <div className="mt-4 space-y-3">
              {stats.recentFiles.map((file) => (
                <Link key={file.id} href="/app" className="flex items-center justify-between text-sm hover:text-brand-600">
                  <span className="truncate">{file.name}</span>
                  <span className="text-xs text-gray-500">{formatRelativeTime(file.updated_at)}</span>
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-lg border border-gray-200 bg-white p-6 dark:border-gray-700 dark:bg-gray-800">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Quick Actions</h2>
          <div className="mt-4 space-y-3">
            <Link href="/app" className="block rounded-md bg-brand-600 px-4 py-2 text-center text-sm font-medium text-white hover:bg-brand-700">
              Go to Files
            </Link>
            <Link href="/app" className="block rounded-md border border-gray-200 px-4 py-2 text-center text-sm font-medium text-gray-700 hover:bg-gray-50">
              Upload File
            </Link>
          </div>
        </div>
      </div>

      {totalItems === 0 && (
        <div className="rounded-lg border border-dashed border-gray-300 bg-white p-8 text-center dark:border-gray-700 dark:bg-gray-800">
          <p className="text-gray-600 dark:text-gray-400">Get started by uploading your first file.</p>
          <Link href="/app" className="mt-4 inline-block rounded-md bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700">
            Upload File
          </Link>
        </div>
      )}
    </div>
  );
}
