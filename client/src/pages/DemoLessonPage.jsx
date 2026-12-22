import { useParams } from 'react-router-dom'
import AppShell from '../components/AppShell'
import DemoNotFound from '../components/DemoNotFound'
import LessonBody from '../components/LessonBody'
import LessonView from '../components/LessonView'
import { DEMO_COURSE, demoCoursePath, demoLessonPath, getDemoLessonBySlug } from '../demo/demoData'
import { useDocumentTitle } from '../useDocumentTitle'

export default function DemoLessonPage() {
  const { courseSlug, lessonSlug } = useParams()
  const lesson = getDemoLessonBySlug(courseSlug, lessonSlug)

  useDocumentTitle(lesson ? `${lesson.title} | Text to Learn` : 'Not found | Text to Learn')

  if (!lesson) {
    return (
      <DemoNotFound
        message="That lesson doesn't exist in this sample."
        linkTo={demoCoursePath()}
        linkLabel="Back to sample course"
      />
    )
  }

  return (
    <AppShell>
      <LessonView lesson={lesson} course={DEMO_COURSE} courseHref={demoCoursePath()} lessonHref={demoLessonPath}>
        <LessonBody lesson={lesson} readOnly />
      </LessonView>
    </AppShell>
  )
}
