// Which courses a visitor should see in menus and listings.
// Hidden courses (isActive: false) stay visible to admins and to students already enrolled in them.
export function visibleCourseFilter(user) {
  if (user?.role === "ADMIN") return {};
  const enrolled = user?.enrolledCourses || [];
  return enrolled.length
    ? { $or: [{ isActive: { $ne: false } }, { _id: { $in: enrolled } }] }
    : { isActive: { $ne: false } };
}
