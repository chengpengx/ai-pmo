/** 触发浏览器下载CSV文件 */
export function downloadExport(type: 'projects' | 'risks') {
  const link = document.createElement('a');
  link.href = `/api/export/${type}`;
  link.download = `${type}_export.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
