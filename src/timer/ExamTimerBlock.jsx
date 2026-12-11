import React, { useEffect, useState } from 'react';
import { FormattedMessage, useIntl } from 'react-intl';
import {
  Button, Alert, breakpoints, useMediaQuery, useToggle,
} from '@openedx/paragon';
import CountDownTimer from './CountDownTimer';
import { ExamStatus, IS_STARTED_STATUS } from '../constants';
import TimerProvider from './TimerProvider';
import {
  Emitter, useActiveAttempt, useExpireExam, useStopExam, useSubmitExam,
} from '../data';
import {
  TIMER_IS_CRITICALLY_LOW,
  TIMER_IS_LOW,
  TIMER_LIMIT_REACHED,
  TIMER_REACHED_NULL,
} from './events';

// Keeps the timer and "End My Exam" in view while the learner scrolls through the exam. The bar sticks to the top of
// its parent, which spans the whole sequence (or tab page). It is only sticky on large screens: below the lg
// breakpoint it stacks into a column that would cover too much of the viewport. The z-index lifts it over the unit
// content but leaves it under dropdowns (1000), such as the header's user menu, which can open over it.
const STICKY_STYLE = { position: 'sticky', top: 0, zIndex: 1 };

/**
 * Exam timer block component.
 */
const ExamTimerBlock = () => {
  const intl = useIntl();
  const attempt = useActiveAttempt();
  const [isShowMore, showMore, showLess] = useToggle(false);
  const [alertVariant, setAlertVariant] = useState('info');
  const [timeReachedNull, setTimeReachedNull] = useState(false);
  const expireExam = useExpireExam();
  const stopExam = useStopExam();
  const submitExam = useSubmitExam();
  const isSticky = useMediaQuery({ minWidth: breakpoints.large.minWidth });

  if (!attempt || !IS_STARTED_STATUS(attempt.attempt_status)) {
    return null;
  }

  const onLowTime = () => setAlertVariant('warning');
  const onCriticalLowTime = () => setAlertVariant('danger');
  const onTimeReachedNull = () => setTimeReachedNull(true);
  const onLimitReached = () => expireExam.mutate();

  const handleEndExamClick = () => {
    // if timer reached 00:00 submit exam right away
    // instead of trying to move user to ready_to_submit page
    if (timeReachedNull) {
      submitExam.mutate();
    } else {
      stopExam.mutate();
    }
  };

  // eslint-disable-next-line react-hooks/rules-of-hooks
  useEffect(() => {
    Emitter.once(TIMER_IS_LOW, onLowTime);
    Emitter.once(TIMER_IS_CRITICALLY_LOW, onCriticalLowTime);
    Emitter.once(TIMER_LIMIT_REACHED, onLimitReached);
    Emitter.once(TIMER_REACHED_NULL, onTimeReachedNull);

    return () => {
      Emitter.off(TIMER_IS_LOW, onLowTime);
      Emitter.off(TIMER_IS_CRITICALLY_LOW, onCriticalLowTime);
      Emitter.off(TIMER_LIMIT_REACHED, onLimitReached);
      Emitter.off(TIMER_REACHED_NULL, onTimeReachedNull);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <TimerProvider>
      <Alert
        variant={alertVariant}
        className={isSticky ? 'shadow-sm' : undefined}
        style={isSticky ? STICKY_STYLE : undefined}
      >
        <div
          className="d-flex justify-content-between flex-column flex-lg-row align-items-start"
          data-testid="exam-timer"
        >
          <div>
            <FormattedMessage
              id="exam.examTimer.text"
              defaultMessage='You are taking "{examLink}" as {examType}.'
              values={{
                examLink: (
                  <Alert.Link href={attempt.exam_url_path}>
                    {attempt.exam_display_name}
                  </Alert.Link>
                ),
                examType: attempt.exam_type,
              }}
            />
            {' '}
            {
              isShowMore
                ? (
                  <span>
                    <FormattedMessage
                      id="exam.examTimer.showLess"
                      defaultMessage={'The timer on the right shows the time remaining in the exam. '
                        + 'To receive credit for problems, you must select "Submit" '
                        + 'for each problem before you select "End My Exam" '}
                    />
                    <Alert.Link onClick={showLess}>
                      <FormattedMessage
                        id="exam.examTimer.showLessLink"
                        defaultMessage="Show less"
                      />
                    </Alert.Link>
                  </span>
                )
                : (
                  <Alert.Link onClick={showMore}>
                    <FormattedMessage
                      id="exam.examTimer.showMoreLink"
                      defaultMessage="Show more"
                    />
                  </Alert.Link>
                )
            }
          </div>
          <div
            className="d-flex align-items-center flex-shrink-0 ml-lg-3 mt-2 mt-lg-0"
            aria-label={intl.formatMessage({
              id: 'exam.aria.examTimerAndEndExamButton',
              defaultMessage: 'Exam timer and end exam button',
            })}
          >

            {attempt.attempt_status !== ExamStatus.READY_TO_SUBMIT && (
              <Button data-testid="end-button" className="mr-3" variant="outline-primary" onClick={handleEndExamClick}>
                <FormattedMessage
                  id="exam.examTimer.endExamBtn"
                  defaultMessage="End My Exam"
                />
              </Button>
            )}

            <CountDownTimer attempt={attempt} />

          </div>
        </div>
      </Alert>
    </TimerProvider>
  );
};

export default ExamTimerBlock;
