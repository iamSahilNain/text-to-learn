import { Link, useParams } from 'react-router-dom'
import { demoLessonPath, getDemoCourse } from '../demo/demoData'
import { exportInBrowser, usePdfExport } from '../hooks/usePdfExport'
import { useSampleReplay } from '../hooks/useSampleReplay'
import { allLessons, countCompleted, nextUnread } from '../lib/courseShape'
import { useProgress } from '../lib/progress'
import AppShell from '../components/AppShell'
import BuildSign from '../components/BuildSign'
import CourseHeader from '../components/CourseHeader'
import CourseMap from '../components/CourseMap'
import CourseProgress from '../components/CourseProgress'
import DemoNotFound from '../components/DemoNotFound'
import RunResult from '../components/RunResult'
import { useDocumentTitle } from '../useDocumentTitle'

export default function DemoCoursePage() {
  const course = getDemoCourse(useParams().courseSlug)
  useDocumentTitle(course ? `${course.title} | Text to Learn` : 'Not found | Text to Learn')
  return course ? <SampleCourse course={course} /> : <DemoNotFound />
}

// The sample is complete from the start, and can be replayed as a build.
function SampleCourse({ course }) {
  const { shown, generation, generating, writingModuleId, replay, stop } = useSampleReplay(course)
  const { completed } = useProgress()
  const pdf = usePdfExport(() => exportInBrowser({ ...course, title: `${course.title} (Sample course)` }))
  const next = nextUnread(course.modules, completed)

  return (
    <AppShell>
      <CourseHeader course={course} kicker="Prepared sample course">
        {!generating && (
          <>
            {next && (
              <Link to={demoLessonPath(next)} className="btn btn-primary">
                {countCompleted(allLessons(course.modules), completed) > 0 ? 'Continue reading' : 'Start reading'}
              </Link>
            )}
            <button type="button" onClick={replay} className="btn">
              Replay the build
            </button>
          </>
        )}
        <button type="button" onClick={pdf.exportPdf} disabled={pdf.exporting} className="btn">
          {pdf.exporting ? 'Exporting...' : 'Export PDF'}
        </button>
      </CourseHeader>

      {pdf.error && <p role="alert" className="mt-4 font-semibold text-danger">{pdf.error}</p>}

      {generating ? (
        <BuildSign
          modules={shown.modules}
          receivedModuleIds={generation.receivedModuleIds}
          heading="Replaying the build"
          note="This replays the prepared sample through the app's real stream reader. No model is running."
          onCancel={stop}
        />
      ) : (
        <>
          <RunResult generation={generation} onRetry={replay} />
          <CourseProgress modules={shown.modules} completed={completed} />
        </>
      )}

      <CourseMap
        modules={shown.modules}
        lessonHref={demoLessonPath}
        completed={completed}
        writingModuleId={writingModuleId}
        freshModuleIds={generation.receivedModuleIds}
      />
    </AppShell>
  )
}
