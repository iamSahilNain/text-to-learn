// Title block for a course. `children` holds the page's own actions.
export default function CourseHeader({ course, kicker, children }) {
  return (
    <header>
      {kicker && <p className="mb-3 font-semibold text-muted">{kicker}</p>}
      <h1 className="max-w-4xl text-5xl leading-none sm:text-7xl">{course.title}</h1>
      {course.description && <p className="mt-5 max-w-2xl text-lg text-muted">{course.description}</p>}
      {course.tags?.length > 0 && <p className="mt-3 text-sm text-muted">{course.tags.join(' · ')}</p>}
      <div className="mt-7 flex flex-wrap gap-3">{children}</div>
    </header>
  )
}
