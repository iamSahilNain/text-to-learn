import { lessonState, lineStyle } from '../lib/courseShape'

// The whole course as one horizontal line, like the diagram above a train
// door: a group per module, a stop per lesson. It is a picture of facts that
// are always written out next to it, so assistive technology skips it.
export default function StripMap({ modules, completed = {}, currentLessonId, writingModuleId, freshModuleIds = [] }) {
  return (
    <div aria-hidden="true" className="strip">
      {modules.map((courseModule, moduleIndex) => (
        <div
          key={courseModule._id}
          className="flex min-w-0"
          style={{ ...lineStyle(moduleIndex), flex: courseModule.lessons.length || 1 }}
          data-fresh={freshModuleIds.includes(courseModule._id)}
        >
          {courseModule.lessons.map((lesson, lessonIndex) => (
            <span
              key={lesson._id}
              className="strip-stop"
              data-state={lessonState(lesson, { completed, writing: courseModule._id === writingModuleId })}
              data-current={lesson._id === currentLessonId}
              style={{ '--i': lessonIndex }}
            >
              <span className="station" />
            </span>
          ))}
        </div>
      ))}
    </div>
  )
}
